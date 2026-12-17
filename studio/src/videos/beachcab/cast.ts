// The beach-path short: our cast as lit flat sprites in the 3D world (canvas pool, card lighting, contact blobs from the
// bridge / trolley shorts) plus effect cards. Cards live on the NOINK layer so the world ink never outlines their quads.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, fxPuff, Outfit, Expr, FrontOpts, SideOpts, INK } from "./toon";
import { FPS, SHOTS, W, smooth, clamp01, at, carPt, carPose, riderX, placeAt, VIEW, SEAT, HX, HZ, BX, RX, PZ, HSTOP, HPLONK, TRY, STOP2, PLONK, BUMP, V3 } from "./story";
import { UMB } from "./build";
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

// ================= the beach-path cast =================
const who = (i: number, o: Outfit) => ({ i, o, okey: JSON.stringify(o) });
const CYC: Outfit = { jacket: "#2fa39a", pants: "#2b2d42", boots: "#f4f1ea", hat: "bike", cap: "#f4f1ea", hair: "#5a3b2a", skin: "#f5c9a0", buttons: "#fff6e4" };
const JOG: Outfit = { jacket: "#e8588a", pants: "#3b3f78", boots: "#f2c43a", hat: "hair", hair: "#2a2020", skin: "#c99067", buttons: "#fff6e4" };
const TOUR: Outfit = { jacket: "#3a8ee8", pants: "#d8b27a", boots: "#8a5a34", hat: "hair", hair: "#8a5a34", skin: "#ffe2c2", top: "hawaii", build: "stout" };
const MUM: Outfit = { jacket: "#8a62c8", pants: "#3b3f52", boots: "#e2453c", hat: "hair", hair: "#c86a3a", skin: "#f5c9a0", dress: "#8a62c8" };
const COP: Outfit = { jacket: "#2f4a86", pants: "#22283c", boots: "#1e1a24", hat: "cap", cap: "#22335e", skin: "#c99067", buttons: "#e8c45a" };
const EMP: Outfit = { jacket: "#c8e84a", pants: "#2b2d42", boots: "#1e1a24", hat: "cap", cap: "#e8883a", skin: "#f5c9a0", buttons: "#f4f1ea" };
const SUNB: Outfit = { jacket: "#ff8f6a", pants: "#3a8ee8", boots: "#f5c9a0", hat: "hair", hair: "#3b2b2a", skin: "#ecd0b6", top: "hawaii", smart: true, build: "stout" };
type P2 = [number, number];
const fx1 = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, rot = 0, soft = false) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h, rot, soft });
/** world point of a canvas point (cx, cy) on a camera-facing card standing at (x, y, z), nudged toward the camera */
const onCard = (cam: CamInfo, x: number, y: number, z: number, cx: number, cy: number, fwd = 0.06): V3 => {
  const dx = cam.pos.x - x, dz = cam.pos.z - z, n = Math.hypot(dx, dz) || 1, rx = dz / n, rz = -dx / n;
  const u = (cx - 300) * SU, v = (975 - cy) * SU;
  return [x + rx * u + (dx / n) * fwd, y + v, z + rz * u + (dz / n) * fwd];
};

// ---------------- effect cards (no text anywhere) ----------------
/** cartoon pow: a fat jagged star (400 x 400) */
const fxPow = (p: Pen, u: number, col: string) => {
  const pts = (k: number): P2[] => Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * 6.283 + 0.2, r = (i % 2 ? 92 : 170 + 22 * Math.sin(i * 2.3)) * k; return [200 + r * Math.cos(a), 200 + r * Math.sin(a)] as P2; });
  const k = 0.55 + 0.45 * Math.min(1, u * 3); p.poly(pts(k), col, 11); p.poly(pts(k * 0.55), "#ffffff", 0);
};
const fxSweat = (p: Pen) => { p.poly([[40, 6], [62, 52], [58, 74], [40, 84], [22, 74], [18, 52]], "#9fe0ff", 6); p.stroke([[32, 56], [34, 68]], 5, "#ffffff"); };
const fxSpark = (p: Pen, col: string) => p.poly([[50, 4], [60, 40], [96, 50], [60, 60], [50, 96], [40, 60], [4, 50], [40, 40]], col, 5);
const fxStreak = (p: Pen) => p.poly([[4, 16], [250, 6], [250, 26]], "#ffffff", 0);
const fxSand = (p: Pen, u: number) => { for (let i = 0; i < 6; i++) { const a = (195 + i * 30) * Math.PI / 180, d = 40 + 80 * u, r = (34 - 4 * (i % 3)) * (1 - 0.7 * u); p.ell(150 + d * Math.cos(a), 200 + d * 0.8 * Math.sin(a), r, r, i % 2 ? "#e8c88e" : "#d9b476", 5 * (1 - u)); } };
const fxCrab = (p: Pen, k: number) => {
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) p.stroke([[120 + s * 50, 100 + i * 6], [120 + s * (84 + 6 * i), 92 + i * 16 - 8 * ((i + k) % 2)], [120 + s * (94 + 4 * i), 132 + i * 6]], 8, "#c8402c");
    p.stroke([[120 + s * 52, 86], [120 + s * 88, 60]], 11, "#c8402c"); p.ell(120 + s * 94, 42 - 6 * k, 22, 18, "#f06a4a", 6); p.stroke([[120 + s * 22, 76], [120 + s * 24, 46]], 6); p.ell(120 + s * 24, 40, 12, 12, "#ffffff", 5); p.dot(120 + s * 22, 41, 5); }
  p.ell(120, 100, 62, 40, "#f06a4a", 7); p.arc(120, 102, 20, 12, 20, 160, 6);
};
/** two palms pressed together, fingers up */
const fxPray = (p: Pen) => { for (const s of [-1, 1]) { p.poly([[60, 12], [60 + s * 14, 16], [60 + s * 24, 60], [60 + s * 30, 104], [60 + s * 22, 128], [60, 130]], "#f5c9a0", 6); p.band([[60 + s * 4, 136], [60 + s * 34, 134]], "#1f7f78", 20, 3); } p.stroke([[60, 14], [60, 126]], 5); };
/** an open "stop" hand */
const fxPalm = (p: Pen) => { const skin = "#f5c9a0"; for (const [x, y] of [[34, 26], [52, 14], [71, 14], [89, 26]]) { p.stroke([[x, y], [x * 0.75 + 15, 74]], 21); } p.stroke([[12, 66], [38, 88]], 21); p.ell(61, 84, 34, 34, skin, 6); for (const [x, y] of [[34, 26], [52, 14], [71, 14], [89, 26]]) p.stroke([[x, y], [x * 0.75 + 15, 78]], 13, skin); p.stroke([[12, 66], [40, 88]], 13, skin); };
const fxPhone = (p: Pen) => { p.poly([[14, 10], [50, 4], [62, 112], [26, 118]], "#2b2d36", 6); p.poly([[20, 22], [47, 18], [55, 98], [29, 102]], "#7fd6ea", 0); };
const fxBell = (p: Pen) => { p.ell(60, 66, 46, 46, "#f2c43a", 8, 180, 360); p.poly([[8, 66], [112, 66], [112, 80], [8, 80]], "#e0a63a", 7); p.ell(60, 18, 9, 9, "#fff6e4", 6); };
const fxArcs = (p: Pen, u: number, col: string) => { for (let k = 0; k < 3; k++) { const r = 40 + 55 * k + 20 * u, pts: P2[] = []; for (let i = 0; i <= 12; i++) { const a = -0.8 + 1.6 * i / 12; pts.push([30 + r * Math.cos(a), 128 + r * Math.sin(a)]); } p.stroke(pts, 20 - 3 * k, INK); p.stroke(pts, 11 - 2 * k, col); } };
const fxQ = (p: Pen) => { const c: P2[] = []; for (let i = 0; i <= 16; i++) { const a = (200 + i * 15.5) * Math.PI / 180; c.push([100 + 46 * Math.cos(a), 78 + 46 * Math.sin(a)]); } c.push([100, 140], [100, 160]); p.stroke(c, 44); p.stroke(c, 24, "#ffd84a"); p.ell(100, 208, 18, 18, "#ffd84a", 10); };

// ---------------- helpers ----------------
const standing = (cam: CamInfo, out: Stage, i: number, o: Outfit, x: number, z: number, t: number, fo: FrontOpts, y = 0, roll = 0, shadow = true, sc = 1) => {
  out.places.push({ ...person(cam, who(i, o), x, y, z, { side: false, mirror: false }, { mode: "stand", blink: lidAt(t, i), ...fo }, {}, sc), roll });
  if (shadow) blob(out, x, 0, z, 1, 0.9);
};
const running = (cam: CamInfo, out: Stage, i: number, o: Outfit, x: number, z: number, t: number, fo: FrontOpts) =>
  standing(cam, out, i, o, x, z, t, { mode: "march", phase: q((t * 2.9 + i * 0.37) % 1, 16), lift: 120, ...fo }, 0.06 * Math.abs(Math.sin(t * 9 + i)));
const walking = (cam: CamInfo, out: Stage, i: number, o: Outfit, x: number, z: number, t: number, dx: number, fo: FrontOpts = {}) => {
  const ph = q((t * 1.6 + i * 0.31) % 1, 16);
  out.places.push(person(cam, who(i, o), x, 0, z, viewOf(cam, x, z, dx, 0), { mode: "stroll", phase: ph, expr: "smile", blink: lidAt(t, i), ...fo }, { mode: "march", phase: ph, expr: "smile", blink: lidAt(t, i), stride: 0.7 }));
  blob(out, x, 0, z, 1, 0.9);
};
const powAt = (out: Stage, key: string, t: number, t0: number, p: V3, s: number, col = "#ffd84a") => { const d = t - t0; if (d >= 0 && d < 0.34) fx1(out, `${key}${Math.floor(d * 24)}`, 400, 400, (q2) => fxPow(q2, d * 2.9, col), p[0], p[1], p[2], s, s, 0.2 * d); };
const puffs = (out: Stage, key: string, t: number, t0: number, pts: V3[], s = 0.8) => { const d = t - t0; if (d < 0 || d > 0.6) return; pts.forEach((p, i) => fx1(out, `${key}${Math.floor(d * 20)}`, 300, 300, (q2) => fxPuff(q2, d / 0.6), p[0], p[1], p[2], s * (1 + 0.15 * i), s, 0, true)); };
const sparkles = (out: Stage, cam: CamInfo, t: number, t0: number, c: V3, n: number, R: number, col = "#fff3b0") => {
  const d = t - t0; if (d < 0 || d > 0.8) return;
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + 0.5, r = R * easeO(d * 2.2), s = 0.2 * (1 - d / 0.8) + 0.03; fx1(out, `spk${col}`, 100, 100, (p) => fxSpark(p, col), c[0] + cam.right.x * r * Math.cos(a), c[1] + r * Math.sin(a), c[2] + cam.right.z * r * Math.cos(a), s, s, d * 2); }
};
const easeO = (u: number) => 1 - (1 - clamp01(u)) ** 3;
const sweat = (out: Stage, cam: CamInfo, t: number, x: number, y: number, z: number, i = 0) => { const u = (t * 1.5 + i * 0.4) % 1; const p = onCard(cam, x, y, z, 175, 300 + 60 * u, 0.1); fx1(out, "sweat", 80, 90, fxSweat, p[0], p[1], p[2], 0.13, 0.15); };
const streaks = (out: Stage, cam: CamInfo, t: number, x0: number, dirX: number, n = 8) => {
  for (let i = 0; i < n; i++) { const u = (t * 3 + i * 0.37) % 1, z = i % 2 ? 2.2 + 0.5 * Math.sin(i * 2) : -2.5 - 0.4 * Math.sin(i * 3); if (Math.abs(x0 - 3 - 7 * u * dirX - cam.pos.x) < 2.5) continue;
    out.fx.push({ key: "streak", cw: 256, ch: 32, draw: fxStreak, x: x0 - 3 - 7 * u * dirX, y: 0.04, z, w: 2.4, h: 0.12, flat: true, rot: 0, soft: true }); }
};

// ---------------- shots ----------------
const shots = (cam: CamInfo, out: Stage, id: number, t: number) => {
  const PL = (depth: number, nx: number): V3 => { const v = VIEW[id]; return placeAt(v.pos, v.tgt, v.fov, depth, nx); };
  if (id === 1) {
    // the taxi rolls straight at the cyclist, stops a hand's width from his bike; he plonks the bike on its hood
    const m = PL(4.1, -0.5), st = at(t, HSTOP), lift = t > HPLONK - 0.55 && t < HPLONK + 0.12, done = at(t, HPLONK + 0.12);
    const b = onCard(cam, m[0], 0, m[2], 470, 560);
    void b;
    standing(cam, out, 1, CYC, m[0], m[2], t, done ? { expr: "grin", look: 0.5, headTilt: 5, reach: [[215, 610], [385, 610]] }
      : lift ? { expr: "stern", look: 0.8, headTilt: 6, reach: [[400, 430], [505, 470]] }
      : st ? (() => { const w = TRY.some((t0) => t >= t0 + 0.12 && t < t0 + 0.72); return { expr: t < 2.1 ? "shock" : "stern", look: 0.8, headTilt: t < 2.1 ? -4 : w ? 8 : 3, reach: [null, w ? [500, 350 + 10 * Math.sin(t * 30)] : [505, 530]] } as FrontOpts; })()
      : { expr: "shock", look: 0.4, headTilt: -8, reach: [[110, 400 + 14 * Math.sin(t * 30)], [490, 400 - 14 * Math.sin(t * 30)]] });
    if (TRY.some((t0) => t >= t0 + 0.12 && t < t0 + 0.72)) { const h = onCard(cam, m[0], 0, m[2], 504, 318 + 10 * Math.sin(t * 30), 0.1); fx1(out, "palm", 120, 130, fxPalm, h[0], h[1], h[2], 0.26, 0.28, 0.08); }
    if (st && t < 3.2) sweat(out, cam, t, m[0], 0, m[2]);
    // people leaping out of the way behind it
    const u = smooth(t / 0.9), run = t < 1.5;
    for (const [i, o, x, z0, z1] of [[2, JOG, BX - 4.6, 1.75, 2.35], [3, TOUR, BX - 5.6, -2.0, -2.5], [4, MUM, BX - 8.2, 1.7, 2.3]] as const) {
      const z = z0 + (z1 - z0) * u;
      if (run) running(cam, out, i, o, x, z, t, { expr: "shock", reach: [[130, 330], [470, 330]] });
      else standing(cam, out, i, o, x, z, t, { expr: done ? "relief_open" : "nervous", look: i === 3 ? -0.5 : 0.5, reach: done ? undefined : [[240, 560], [360, 560]] });
    }
    if (t < HSTOP) streaks(out, cam, t, carPose(1, t).x, 1, 8);
    const nose = carPt(1, t, 1.3, 0.1, 0.9), n2 = carPt(1, t, 1.3, 0.1, -0.9);
    puffs(out, "pf", t, HSTOP - 0.15, [nose, n2], 1.0);
    powAt(out, "pl", t, HPLONK, carPt(1, t, 1.5, 1.05, -0.62), 0.75);
  }
  if (id === 2) {
    if (t < W.turns) { // strollers on the path, seen from above the road
      walking(cam, out, 2, JOG, RX + 4 - 1.1 * (t - 5), 0.9, t, -1); walking(cam, out, 3, TOUR, RX - 3.5 + 0.9 * (t - 5), -0.6, t, 1); walking(cam, out, 4, MUM, RX + 1.2 + 0.8 * (t - 5), -1.9, t, 1);
    } else { // corner: the taxi swings in, two walkers turn and stare
      const s = at(t, W.walkers);
      standing(cam, out, 2, JOG, -17.6, 0.2, t, { expr: s ? "shock" : "smile", look: -0.5, reach: s ? [[200, 480], [400, 480]] : undefined });
      standing(cam, out, 3, TOUR, -19.6, 1.4, t, { expr: s ? "shock" : "neutral", look: -0.5 });
    }
  }
  if (id === 3) {
    // rolling along the path, happily; people run ahead of it
    const c = carPose(3, t);
    running(cam, out, 2, JOG, c.x + 3.2, 0.9 + 0.06 * Math.sin(t * 3), t, { expr: "shock", reach: [[130, 340], [470, 340]] });
    running(cam, out, 3, TOUR, c.x + 2.4, -1.05, t, { expr: "nervous", reach: [[150, 480], [450, 480]] });
    sweat(out, cam, t, c.x + 2.4, 0, -1.05, 1);
    streaks(out, cam, t, c.x, 1, 10);
    for (let k = 0; k < 2; k++) { const u = (t * 2.4 + k * 0.5) % 1; fx1(out, `tp${Math.floor(u * 10)}`, 300, 300, (p) => fxPuff(p, u), c.x - 1.9 - 1.6 * u, 0.35, c.z + (k ? 0.7 : -0.7), 0.9, 0.7, 0, true); }
  }
  if (id === 4 || id === 8) {
    // three people behind one thin palm
    const ok = id === 8 && at(t, W.hurt - 0.35), pop = id === 4 ? smooth((t - 12.5) / 0.25) : 1, near = id === 4 && t > 13.2 && t < 14.0;
    const sp = ok ? 1.0 + 0.4 * smooth((t - W.hurt + 0.35) / 0.3) : pop, duck = near ? -0.06 : 0;
    const E = (a: FrontOpts["expr"], b: FrontOpts["expr"]) => (ok ? b : a);
    standing(cam, out, 2, JOG, HX - 0.36 * sp, HZ - 0.35, t, { expr: E(near ? "shock" : "nervous", "relief_open"), look: near ? -0.6 : 0.5, headTilt: -5, reach: ok ? undefined : [[260, 540], [400, 520]] }, duck, 0.07);
    standing(cam, out, 4, MUM, HX + 0.34 * sp, HZ - 0.5, t, { expr: E(near ? "shock" : "nervous", "relief"), look: near ? -0.6 : -0.5, headTilt: 6, reach: ok ? undefined : [[200, 520], [340, 540]] }, duck, -0.07);
    standing(cam, out, 3, TOUR, HX + 0.86 * sp, HZ - 0.75, t, { expr: E(near ? "shock" : "nervous", "grin"), look: near ? -0.6 : -0.4, headTilt: 8, reach: ok ? undefined : [[190, 520], [330, 540]] }, duck, -0.1);
    if (!ok) sweat(out, cam, t, HX + 0.48, 0, HZ - 0.3, 2);
    if (ok) sparkles(out, cam, t, W.hurt - 0.2, [HX, 1.9, HZ + 0.2], 9, 1.0);
  }
  if (id === 5) {
    // the cyclist overtakes: standing on the pedals, front on
    const x = riderX(t), z = 0.95, ph = q((t * 2.6) % 1, 16), sw = 0.07 * Math.sin(t * 2.6 * 6.283);
    out.places.push({ ...person(cam, who(1, CYC), x - 0.28, 0.2, z, { side: false, mirror: false }, { mode: "march", phase: ph, lift: 90, expr: at(t, W.races) ? "pained" : "stern", look: -0.5, blink: lidAt(t, 1), reach: [[165, 545], [435, 545]] }, {}), roll: sw });
    blob(out, x, 0, z, 1.2, 0.9);
    streaks(out, cam, t, x, 1, 12);
    sweat(out, cam, t, x - 0.28, 0.2, z, 0); sweat(out, cam, t, x - 0.28, 0.25, z, 1);
  }
  if (id === 6) {
    // eyes shut, hands together, the taxi rolling up behind him ... it stops
    const m = PL(3.4, -0.42), pr = at(t, W.front + 0.25), st = at(t, STOP2), open = at(t, STOP2 + 0.28);
    standing(cam, out, 1, CYC, m[0], m[2], t, open ? { expr: "relief_open", headTilt: 5, reach: [[225, 600], [375, 600]] }
      : pr ? { expr: "nervous", blink: 1, headTilt: -3 + 1.2 * Math.sin(t * 22), reach: [[282, 520], [318, 520]] }
      : { expr: "nervous", look: 0.7, reach: [[200, 560], [400, 560]] });
    if (pr && !open) { const h = onCard(cam, m[0], 0, m[2], 300, 488, 0.09); fx1(out, "pray", 120, 160, fxPray, h[0], h[1], h[2], 0.2, 0.27); sweat(out, cam, t, m[0], 0, m[2], 0); }
    puffs(out, "pf", t, STOP2 - 0.12, [carPt(6, t, 1.3, 0.1, 0.9), carPt(6, t, 1.3, 0.1, -0.9)], 1.0);
    if (st) sparkles(out, cam, t, STOP2 + 0.28, onCard(cam, m[0], 0, m[2], 300, 330, -0.1), 8, 0.62);
  }
  if (id === 7) {
    // bike onto the hood; hands dusted off; then the phone
    const m = PL(3.9, -0.52), lift = t > PLONK - 0.55 && t < PLONK + 0.12, done = at(t, PLONK + 0.12), call = at(t, W.calls - 0.1);
    standing(cam, out, 1, CYC, m[0], m[2], t, call ? { expr: at(t, W.police) ? "talk" : "neutral", look: 0.3, headTilt: 4, reach: [null, [438, 372]] }
      : done ? { expr: "smile_closed", look: 0, headTilt: 4, reach: [[275 + 16 * Math.sin(t * 24), 590], [325 - 16 * Math.sin(t * 24), 590]] }
      : lift ? { expr: "stern", look: -0.8, headTilt: 6, reach: [[400, 430], [505, 470]] } : { expr: "stern", look: 0.8, reach: [null, [505, 540]] });
    powAt(out, "pl", t, PLONK, carPt(7, t, 1.5, 1.05, 0.72), 0.75);
    if (call) { const e = onCard(cam, m[0], 0, m[2], 428, 338, 0.09); fx1(out, "phone", 76, 124, fxPhone, e[0], e[1], e[2], 0.17, 0.28, 0.12); }
  }
  if (id === 9) {
    // a human at the (wheel-less) front, bouncing off across the sand past a sunbather
    const s = carPt(9, t, ...SEAT);
    out.places.push({ ...person(cam, who(5, EMP), s[0], s[1] + 0.17 + 0.02 * Math.sin(t * 15), s[2], { side: false, mirror: false }, { mode: "sit", expr: at(t, W.across) ? "nervous" : "smile", look: 0.2, blink: lidAt(t, 5), reach: [[245, 720], [355, 720]] }, {}, 0.93) });
    const m: V3 = [4.45, 0, -12.2];
    out.places.push(person(cam, who(6, SUNB), m[0], 0.0, m[2], { side: false, mirror: false }, { mode: "sit", expr: at(t, W.across) ? "stern" : "neutral", look: 0.7, headTilt: -6, blink: lidAt(t, 6) }, {}));
    blob(out, m[0] - 0.05, 0, m[2] - 0.06, 1.1, 0.9);
    for (let k = 0; k < 6; k++) { const u = (t * 2 + k / 6) % 1, p = carPt(9, t, -1.5 - 1.5 * u, 0.25 + 0.35 * u, k % 2 ? 0.75 : -0.75); fx1(out, `sd${Math.floor(u * 10)}`, 300, 300, (g) => fxSand(g, u), p[0], p[1], p[2], 0.85, 0.85); }
    const cq = 0.1 * (t - 23.9), k = Math.floor(t * 9) % 2; fx1(out, `crab${k}`, 240, 160, (p) => fxCrab(p, k), 4.7 + 0.68 * cq, 0.2, -12.95 - 0.73 * cq, 0.5, 0.34);
  }
  if (id === 10) {
    // a police officer raises the digital fence; the taxi boops into it
    const m = PL(4.4, -0.46), up = at(t, W.digital - 0.2), b = at(t, BUMP);
    standing(cam, out, 7, COP, m[0], m[2], t, up ? { expr: b ? "smile_closed" : "smile", look: 0.6, headTilt: b ? 5 : 0, reach: [null, [490, 440 + (b ? 0 : 8 * Math.sin(t * 10))]] } : { expr: "stern", look: 0.5, reach: [[215, 600], [385, 600]] });
    powAt(out, "bp", t, BUMP, [RX + 0.45, 1.25, PZ - 0.1], 0.8, "#bff8ff");
    if (b) { const u = (t * 1.6) % 1; void u; sparkles(out, cam, t, BUMP, [RX, 0.95, PZ - 0.1], 9, 1.1, "#bff8ff"); }
  }
  if (id === 11) {
    // taxi or bicycle? both do their best
    const m = PL(5.4, -0.1), r = at(t, W.robotaxi), bi = at(t, W.bicycle), se = at(t, W.send), ev = at(t, W.bikes2);
    standing(cam, out, 1, CYC, m[0], m[2], t, ev ? { expr: "laugh", headTilt: 5 * Math.sin(t * 9), wave: Math.sin(t * 13) }
      : se ? { expr: "grin", look: 0, headTilt: 4, reach: [null, [380, 560]] }
      : bi ? { expr: "grin", look: -0.8, headTilt: -6, reach: [[110, 520], null] }
      : r ? { expr: "neutral", look: 0.8, headTilt: 6, reach: [null, [490, 520]] }
      : { expr: "neutral", look: 0, reach: [[150, 560], [450, 560]] });
    if (r && !se) { const q2 = onCard(cam, m[0], 0, m[2], 300, 35, 0.02), s = 0.36 + 0.03 * Math.sin(t * 9); fx1(out, "qm", 200, 240, fxQ, q2[0], q2[1], q2[2], s, s * 1.2); }
    if (bi) { const d = t - W.bicycle, on = d < 0.9; if (on) { const c: V3 = [BX + 0.15, 1.7, 1.2]; fx1(out, "bell", 120, 90, fxBell, c[0], c[1] + 0.25, c[2], 0.36, 0.27, 0.25 * Math.sin(d * 30)); sparkles(out, cam, t, W.bicycle, [BX + 0.1, 1.2, 1.3], 8, 0.8); } }
    if (r && !bi) sparkles(out, cam, t, W.robotaxi, carPt(11, t, 1.2, 1.3, 0), 9, 1.1, "#ffb0c8");
    walking(cam, out, 4, MUM, BX - 11 + 0.9 * (t - 30), 0.75, t, 1);
  }
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  shots(cam, out, id, t);
  return out;
};
export { FPS };
