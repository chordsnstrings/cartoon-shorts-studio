// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, P2, bodyFront, bodySide, fxBurst, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, INK } from "./toon";
import {
  FPS, V3, SHOTS, W, smooth, clamp01, at, camAt, bargeAt, cartX, OCEAN, PAD, HANG_X, ROAD_Z, DECK_Y, BR, BOOST_AXIS_Y, BARGE_L, BEACH,
  C3, BOOST_H,
} from "./story";
import { fxSparkle, fxGlow } from "./sat";
import { fxPow } from "./robot_fx";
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

// ================= the catch short's cast =================
const ROSA: Outfit = { jacket: "#f08a2a", pants: "#3b3f52", boots: "#3a2a20", hat: "cap", cap: "#ffd23c", hair: "#3a2420", skin: "#c99067" };
const TED: Outfit = { jacket: "#5b78c9", pants: "#4a4458", boots: "#5a3b2a", hat: "hair", hair: "#6a3b22", skin: "#f5c9a0" };
const DECK: Outfit = { jacket: "#f1ece0", pants: "#2f3a5a", boots: "#2a2a30", hat: "cap", cap: "#2f3a5a", hair: "#2a1a14", skin: "#8d5a3c", build: "stout" };
const who = (i: number, o: Outfit) => ({ i, o, okey: JSON.stringify(o) });

/** a standing character (front card), y lift for jumps; returns the placement so props can find its canvas points */
const standing = (cam: CamInfo, out: Stage, i: number, o: Outfit, p: V3, t: number, fo: FrontOpts, lift = 0, shadow = true) => {
  const pl = person(cam, who(i, o), p[0], p[1] + lift, p[2], { side: false, mirror: false }, { mode: "stand", blink: lidAt(t, i), ...fo }, {});
  out.places.push(pl);
  if (shadow) blob(out, p[0], p[1], p[2], 1, lift > 0 ? 0.6 : 0.9);
  return pl;
};
/** world point of a canvas point (cx, cy) on an upright camera-facing card standing at (x, y, z), pulled `fwd` m toward the lens */
const onCard = (cam: CamInfo, x: number, y: number, z: number, cx: number, cy: number, fwd = 0.05, sc = 1): V3 => {
  const yaw = Math.atan2(cam.pos.x - x, cam.pos.z - z), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const dx = (cx - 300) * SU * sc, fx = Math.sin(yaw) * fwd, fz = Math.cos(yaw) * fwd;
  return [x + rx * dx + fx, y + (975 - cy) * SU * sc, z + rz * dx + fz];
};
const fx1 = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, rot = 0, soft = false) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h, rot, soft });

// ---------------- effect cards (no text anywhere) ----------------
/** a fat cream foam / smoke cloud (300 x 300) */
const fxPuffBig = (p: Pen, seed: number, col = "#f4efe6", col2 = "#e2dccf") => {
  for (let i = 0; i < 7; i++) {
    const a = seed + i * 0.9, r = 52 + 22 * Math.sin(i * 2.1 + seed);
    p.ell(150 + 70 * Math.cos(a), 160 + 40 * Math.sin(a), r, r * 0.85, i % 2 ? col : col2, 0);
  }
  p.ell(150, 150, 80, 70, col, 0);
};
/** thought bubble with a big question mark (256 x 256) */
const fxQ = (p: Pen) => {
  p.ell(128, 118, 100, 92, "#fbfaf4", 9);
  p.ell(60, 222, 16, 14, "#fbfaf4", 6);
  p.arc(128, 92, 34, 32, 200, 400, 20, "#e8483c");
  p.stroke([[150, 112], [130, 128], [128, 146]], 20, "#e8483c");
  p.dot(128, 178, 12, "#e8483c");
};
/** red heart (256 x 256) */
const fxHeart = (p: Pen) => {
  const pts: P2[] = [];
  for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, x = 16 * Math.sin(a) ** 3, y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); pts.push([128 + x * 6.4, 120 + y * 6.4]); }
  p.poly(pts, "#e8483c", 10);
  p.ell(92, 92, 18, 12, "rgba(255,255,255,0.55)", 0, 0, 360, -0.6);
};
/** a cartoon banana (512 x 256): fat yellow crescent, green-brown stem, dark tip, a peel line */
const fxBanana = (p: Pen) => {
  const outer: P2[] = [], inner: P2[] = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24, a = Math.PI * (0.12 + 0.76 * u), th = 10 + 58 * Math.sin(u * Math.PI) ** 0.8;
    const cx = 256 + 230 * Math.cos(a), cy = -60 + 250 * Math.sin(a);
    outer.push([cx, cy]); inner.push([256 + (230 - th) * Math.cos(a), -60 + (230 - th) * Math.sin(a) * 1.0 - th * 0.1]);
  }
  p.poly([...outer, ...inner.reverse()], "#ffd84a", 11);
  const mid: P2[] = outer.slice(4, 21).map(([x, y], i) => [x + (256 - x) * 0.12, y - 24 - 6 * Math.sin((i / 16) * Math.PI)] as P2);
  p.stroke(mid, 7, "#e3b02c");
  const s0 = outer[24], s1 = inner[0];
  p.poly([[s0[0] - 6, s0[1] - 10], [s0[0] - 40, s0[1] - 46], [s0[0] - 28, s0[1] - 58], [s1[0] + 10, s1[1] - 8]], "#7a8a3a", 9);
  const e = outer[0];
  p.ell(e[0] - 4, e[1] - 6, 12, 10, "#4a3a20", 7);
};
/** a seagull (256 x 128), wings up or down */
const fxGull = (p: Pen, up: boolean) => {
  const wy = up ? 18 : 92;
  p.poly([[128, 70], [70, wy], [30, wy + 16], [96, 78]], "#f6f4ee", 7);
  p.poly([[128, 70], [186, wy], [226, wy + 16], [160, 78]], "#f6f4ee", 7);
  p.ell(128, 76, 26, 15, "#fbfaf4", 7);
  p.poly([[150, 72], [170, 76], [150, 82]], "#f2a93a", 4);
  p.dot(140, 72, 4);
};
/** thumbs-up hand (128 x 160) */
const fxThumb = (p: Pen) => {
  p.poly([[30, 70], [92, 70], [98, 140], [30, 140]], "#c99067", 8);
  p.poly([[44, 74], [48, 26], [64, 18], [70, 36], [66, 74]], "#c99067", 8);
  for (let i = 0; i < 3; i++) p.stroke([[86, 88 + i * 16], [98, 88 + i * 16]], 5, INK);
};
/** welcome mat (512 x 320): coir brown with a dark border and a big red heart, no letters */
const fxMat = (p: Pen) => {
  p.poly([[16, 16], [496, 16], [496, 304], [16, 304]], "#b9874a", 10);
  p.poly([[44, 44], [468, 44], [468, 276], [44, 276]], null, 8);
  for (let i = 0; i < 26; i++) p.stroke([[54 + i * 16, 54], [54 + i * 16, 64]], 4, "#9a6c38");
  const pts: P2[] = [];
  for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, x = 16 * Math.sin(a) ** 3, y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); pts.push([256 + x * 6, 160 + y * 6]); }
  p.poly(pts, "#d8443a", 8);
};
/** a pair of fluffy pink slippers, side view, toes pointing right (512 x 256) */
const fxSlippers = (p: Pen) => {
  for (const [ox, oy] of [[0, 0], [60, 40]] as const) {
    const sole: P2[] = [[40 + ox, 190 + oy], [400 + ox, 190 + oy], [440 + ox, 176 + oy], [446 + ox, 156 + oy], [430 + ox, 140 + oy], [40 + ox, 150 + oy], [26 + ox, 170 + oy]];
    p.poly(sole, "#e86f98", 10);
    p.poly([[180 + ox, 150 + oy], [190 + ox, 96 + oy], [300 + ox, 92 + oy], [420 + ox, 130 + oy], [440 + ox, 156 + oy], [200 + ox, 160 + oy]], "#f59ab8", 10);
    for (let i = 0; i < 6; i++) p.ell(206 + i * 22 + ox, 98 + oy - 4 * Math.sin(i), 16, 14, "#fff0f5", 5);
  }
};
/** little house with a heart door (256 x 256) */
const fxHome = (p: Pen) => {
  p.ell(128, 128, 116, 112, "#fbfaf4", 9);
  p.poly([[60, 130], [128, 62], [196, 130]], "#e8483c", 9);
  p.poly([[78, 126], [178, 126], [178, 196], [78, 196]], "#f2c43a", 9);
  p.poly([[114, 152], [142, 152], [142, 196], [114, 196]], "#7a4a2a", 7);
};
/** in-and-out arrows (256 x 256) */
const fxInOut = (p: Pen) => {
  p.ell(128, 128, 116, 112, "#fbfaf4", 9);
  p.stroke([[60, 100], [180, 100]], 18, "#3a9a5a"); p.poly([[176, 78], [206, 100], [176, 122]], "#3a9a5a", 6);
  p.stroke([[196, 160], [76, 160]], 18, "#3a64b8"); p.poly([[80, 138], [50, 160], [80, 182]], "#3a64b8", 6);
};
/** phone with a heart on screen (posted) (192 x 256) */
const fxPost = (p: Pen) => {
  p.poly([[40, 20], [152, 20], [152, 236], [40, 236]], "#2b2f3a", 10);
  p.poly([[54, 40], [138, 40], [138, 206], [54, 206]], "#8fe3ff", 0);
  const pts: P2[] = [];
  for (let i = 0; i <= 30; i++) { const a = (i / 30) * Math.PI * 2, x = 16 * Math.sin(a) ** 3, y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); pts.push([96 + x * 2.6, 120 + y * 2.6]); }
  p.poly(pts, "#e8483c", 5);
};
/** calendar page with rings and a gold star, no numbers (256 x 256) */
const fxCal = (p: Pen) => {
  p.poly([[34, 50], [222, 50], [222, 228], [34, 228]], "#fbfaf4", 10);
  p.poly([[34, 50], [222, 50], [222, 96], [34, 96]], "#e8483c", 10);
  for (const x of [80, 176]) p.stroke([[x, 30], [x, 66]], 14, "#5a5e6a");
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) p.ell(68 + c * 40, 124 + r * 36, 9, 9, "#c9ccd4", 0);
  const st: P2[] = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 18 : 40; st.push([188 + rr * Math.cos(a), 196 + rr * Math.sin(a)]); }
  p.poly(st, "#ffd23c", 6);
};
/** popcorn bucket (192 x 256): red/white stripes, puffs on top */
const fxPopcorn = (p: Pen) => {
  p.poly([[30, 80], [162, 80], [146, 240], [46, 240]], "#fbfaf4", 9);
  for (let i = 0; i < 3; i++) p.poly([[44 + i * 44, 82], [66 + i * 44, 82], [62 + i * 42, 238], [44 + i * 40, 238]], "#e8483c", 0);
  p.poly([[30, 80], [162, 80], [146, 240], [46, 240]], null, 9);
  for (let i = 0; i < 9; i++) p.ell(40 + (i % 5) * 28, 70 - Math.floor(i / 5) * 22 + 6 * Math.sin(i), 20, 17, "#fff6d8", 5);
};

// ---------------- helpers ----------------
const puff = (out: Stage, key: string, i: number, x: number, y: number, z: number, s: number, u: number, col?: string, col2?: string) =>
  fx1(out, `${key}${i % 3}|${Math.floor(u * 16)}`, 300, 300, (p) => fxPuffBig(p, i, col, col2), x, y, z, s, s * 0.85, 0, true);
/** an icon that pops in (overshoot) at t0 and stays until t1 */
const popIcon = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, t: number, t0: number, t1: number, x: number, y: number, z: number, w: number, h: number) => {
  if (t < t0 - 2 / FPS || t > t1) return;
  const d = t - (t0 - 2 / FPS), k = d < 0.12 ? 0.4 + 5 * d : d < 0.24 ? 1.0 + 0.15 * Math.sin(((d - 0.12) / 0.12) * Math.PI) : 1;
  const out_ = t > t1 - 0.15 ? Math.max(0.05, (t1 - t) / 0.15) : 1;
  fx1(out, key, cw, ch, draw, x, y + 0.05 * w * Math.sin(t * 5), z, w * k * out_, h * k * out_);
};
/** ground point along shot `id`'s opening view: depth m forward, lat m to the right, at height y */
const along = (id: number, depth: number, lat: number, y: number): V3 => {
  const c = camAt(id, SHOTS[id - 1].a), fx = c.look[0] - c.pos[0], fz = c.look[2] - c.pos[2], n = Math.hypot(fx, fz) || 1, ux = fx / n, uz = fz / n;
  return [c.pos[0] + ux * depth - uz * lat, y, c.pos[2] + uz * depth + ux * lat];
};
/** a world point `d` m in front of the CURRENT camera, offset by r (screen right, m) and u (up, m) */
const front = (cam: CamInfo, d: number, r: number, u: number): V3 => {
  const fwd = new THREE.Vector3(); fwd.crossVectors(new THREE.Vector3(0, 1, 0), cam.right).normalize(); // horizontal forward
  return [cam.pos.x + fwd.x * d + cam.right.x * r, cam.pos.y + u, cam.pos.z + fwd.z * d + cam.right.z * r];
};
const QUAY_Y = 1.2;

// ---------------- the shots ----------------
const port = (cam: CamInfo, out: Stage, id: number, t: number) => {
  const b = bargeAt(id, t).p;
  // bow foam + stern wash, wherever the barge is
  for (let i = 0; i < 5; i++) { const u = ((t * 0.9 + i / 5) % 1); puff(out, "bow", i, b[0] + BARGE_L / 2 + 5 - 3 * u, 0.6 + 0.6 * u, b[2] + (i % 2 ? 1 : -1) * (4 + 7 * u), 3 + 4 * u, u); }
  if (id === 1) {
    const big = at(t, W.boat);
    const r = along(1, 4.0, -0.5, QUAY_Y), d = along(1, 4.4, 0.62, QUAY_Y);
    standing(cam, out, 1, ROSA, r, t, { expr: big ? "laugh" : at(t, W.sailed) ? "shock" : "grin", facing: 1, look: 0.7, headTilt: -8, reach: [null, [500, 300]] }, big ? Math.max(0, 0.1 * Math.sin((t - W.boat) * 10)) : 0);
    standing(cam, out, 2, TED, d, t, { expr: at(t, W.florida) ? "shock" : "smile", facing: -1, look: -0.6, headTilt: -6, prop: "phone" }, 0);
  }
  if (id === 4) { // a banana pops over the river on "Banana"
    const tg = (i: number) => (i === 0 ? [b[0] - 22 - 9, b[2] + BARGE_L * 0 + 15] : [b[0] + 24 + 9, b[2] - 15]);
    for (let k = 0; k < 2; k++) { const [x, z] = tg(k); for (let i = 0; i < 2; i++) { const u = ((t * 1.2 + i / 2) % 1); puff(out, "tugw", k * 2 + i, x + 2, 0.5 + 0.5 * u, z + (i ? 2 : -2), 2.5 + 2.5 * u, u); } }
    const c = camAt(4, Math.round(W.banana * FPS)), k = 0.42;
    popIcon(out, "banana", 512, 256, fxBanana, t, W.banana, 13.65, c.pos[0] + (c.look[0] - c.pos[0]) * k - 4, c.pos[1] + (c.look[1] - c.pos[1]) * k + 9, c.pos[2] + (c.look[2] - c.pos[2]) * k, 14, 7);
  }
  if (id === 5) { // three question bubbles pop over the empty sockets, one per beat
    const ex = b[0] - BOOST_H / 2 + 1 - 1.2, y = b[1] + BOOST_AXIS_Y;
    [[W.thirty, -1.8, 2.6], [W.engines, 1.6, 3.4], [W.missing, 0.2, 5.0]].forEach(([w, dz, dy], i) =>
      popIcon(out, `q${i}`, 256, 256, fxQ, t, w, 15.6, ex - 2, y + dy, b[2] + 4 + dz, 3.0, 3.0));
    void BR;
  }
};

const ocean = (cam: CamInfo, out: Stage, id: number, t: number) => {
  const b = bargeAt(id, t).p;
  for (let i = 0; i < 6; i++) { const u = ((t * 0.9 + i / 6) % 1); puff(out, "obow", i, b[0] + BARGE_L / 2 + 6 - 4 * u, 0.6 + 0.8 * u, b[2] + (i % 2 ? 1 : -1) * (4 + 9 * u), 4 + 5 * u, u); }
  for (let i = 0; i < 4; i++) { const u = ((t * 0.7 + i / 4) % 1); puff(out, "owake", i, b[0] - BARGE_L / 2 - 4 - 18 * u, 0.4, b[2] + (i % 2 ? 1 : -1) * (5 + 4 * u), 5 + 5 * u, u, "rgba(244,250,255,0.85)", "rgba(220,236,250,0.85)"); }
  if (id === 2) {
    for (let i = 0; i < 3; i++) { // gulls keeping pace beside the barge
      const up = Math.floor(t * 4 + i) % 2 === 0;
      fx1(out, `gull|${up}`, 256, 128, (p) => fxGull(p, up), b[0] + 8 + i * 9 + 2 * Math.sin(t * 1.3 + i), 13 + 2 * i + 0.8 * Math.sin(t * 2 + i), b[2] + 16 - 3 * i, 2.4, 1.2);
    }
    standing(cam, out, 3, DECK, [b[0] + 20, b[1] + DECK_Y, b[2] + 8], t, { expr: "grin", facing: 0, wave: 0.6 + 0.4 * Math.sin(t * 8) }, 0);
  }
  if (id === 3) { // the deckhand: "?" on "name?", then a wink-grin, thumbs up and a heart on "You'll thank me later"
    const p: V3 = [b[0] + (C3[0] - OCEAN) - 0.78, b[1] + DECK_Y, b[2] + C3[2] - 2.48];
    const yes = at(t, W.youll);
    const pl = standing(cam, out, 3, DECK, p, t, { expr: at(t, W.later) ? "laugh" : yes ? "grin" : "smile", facing: 0, look: 0, headTilt: yes ? 6 : 0, reach: yes ? [null, [455, 430]] : undefined }, 0);
    if (yes) { const [x, y, z] = onCard(cam, pl.x, pl.y, pl.z, 470, 400, 0.12); fx1(out, "thumb", 128, 160, fxThumb, x, y + 0.05, z, 0.26, 0.32); }
    const [hx, hy, hz] = onCard(cam, pl.x, pl.y, pl.z, 170, 140, 0.1);
    popIcon(out, "qn", 256, 256, fxQ, t, W.name, W.youll - 0.05, hx, hy, hz, 0.55, 0.55);
    popIcon(out, "heart", 256, 256, fxHeart, t, W.thank, 11.3, hx, hy, hz, 0.5, 0.5);
  }
};

const land = (cam: CamInfo, out: Stage, id: number, t: number) => {
  const cx = cartX(id, t);
  // dust kicked up by the wheels while moving
  const mv = Math.abs((cartX(id, t + 0.05) - cartX(id, t - 0.05)) / 0.1) > 0.3;
  if (mv) for (let i = 0; i < 4; i++) { const u = ((t * 0.8 + i / 4) % 1); puff(out, "dust", i, cx - 26 - 4 * u, 0.4 + 0.5 * u, ROAD_Z + (i % 2 ? 4.4 : -4.4), 1.6 + 2 * u, u, "rgba(196,180,150,0.75)", "rgba(176,160,132,0.75)"); }
  if (id === 7) {
    const rp = along(7, 7.2, -0.9, 0);
    const posted = at(t, W.posted);
    standing(cam, out, 1, ROSA, rp, t, { expr: at(t, W.come) ? "laugh" : posted ? "grin" : "smile", facing: -1, look: -0.5, prop: posted && t < W.make ? "phone" : null, wave: at(t, W.make) && t < W.come ? 0.6 + 0.4 * Math.sin(t * 9) : undefined }, 0);
    const [px, py, pz] = onCard(cam, rp[0], 0, rp[2], 200, 120, 0.1);
    popIcon(out, "post", 192, 256, fxPost, t, W.posted, W.make, px, py, pz, 0.6, 0.8);
    // giant welcome mat + giant slippers at the door
    if (at(t, W.make)) {
      const d = t - (W.make - 2 / FPS), k = d < 0.15 ? 0.4 + 4 * d : 1;
      out.fx.push({ key: "mat", cw: 512, ch: 320, draw: fxMat, x: HANG_X - 8, y: 0.07, z: ROAD_Z, w: 16 * k, h: 10 * k, flat: true, rot: Math.PI / 2 });
    }
    popIcon(out, "slippers", 512, 256, fxSlippers, t, W.home - 0.25, 26.2, HANG_X - 16, 2.6, ROAD_Z + 12, 11, 5.5);
    popIcon(out, "home", 256, 256, fxHome, t, W.home, W.come - 0.05, HANG_X - 6, 24, ROAD_Z + 2, 9, 9);
    popIcon(out, "inout", 256, 256, fxInOut, t, W.come, 26.2, HANG_X - 6, 24, ROAD_Z + 2, 9, 9);
  }
};

const beach = (cam: CamInfo, out: Stage, id: number, t: number) => {
  const r = along(8, 5.6, -0.6, 0), d = along(8, 6.0, 0.66, 0);
  const turn = at(t, W.would);
  standing(cam, out, 1, ROSA, r, t, { expr: at(t, W.send) ? "grin" : at(t, W.january) ? "smile" : "neutral", facing: at(t, W.send) ? 0 : 1, look: at(t, W.send) ? 0 : 0.6, headTilt: at(t, W.send) ? 0 : -6, wave: at(t, W.space) ? 0.6 + 0.4 * Math.sin(t * 9) : undefined }, 0);
  const pl = standing(cam, out, 2, TED, d, t, { expr: turn ? (at(t, W.watch) ? "grin" : "smile") : "smile", facing: turn ? 0 : 1, look: turn ? 0 : 0.5, headTilt: turn ? 0 : -6, reach: [[220, 500], [380, 500]] }, 0);
  const [x, y, z] = onCard(cam, pl.x, pl.y, pl.z, 300, 470, 0.12);
  fx1(out, "popcorn", 192, 256, fxPopcorn, x, y, z, 0.42, 0.56);
  // a calendar with a star pops in the sky next to the far booster on "late January"
  const c = camAt(8, Math.round(26.2 * FPS)), dx = c.look[0] - c.pos[0], dz = c.look[2] - c.pos[2], n = Math.hypot(dx, dz);
  const cxp = c.pos[0] + (dx / n) * 60 + (-dz / n) * -9, czp = c.pos[2] + (dz / n) * 60 + (dx / n) * -9;
  if (t < 29.0) popIcon(out, "cal", 256, 256, fxCal, t, W.january, 29.0, cxp, 11, czp, 7, 7);
  void PAD; void front;
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  if (s.place === "port") port(cam, out, id, t);
  else if (s.place === "ocean") ocean(cam, out, id, t);
  else if (s.place === "land") land(cam, out, id, t);
  else beach(cam, out, id, t);
  void smooth; void clamp01; void fxSparkle; void fxGlow; void fxPow; void fxBurst;
  return out;
};
export { FPS };
