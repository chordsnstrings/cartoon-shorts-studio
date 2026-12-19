// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, INK, rrect } from "./toon";
import { FPS, SHOTS, W, clamp01, at, BUYER, NEIGH, HIT, REST, HIT_T, LAND_T, droneAt, zipAt, DROP, POD_LAND1, POD_LAND6, POD_DROP6, HEX4, ZIP4, V3 } from "./story";
import { fxSparkle, fxPow, fxShake } from "./robot";
import { fxBurst, fxPuff, fxStars, fxCloud } from "./toon";
import { fxShampoo, fxQ, fxZap, fxContract, fxBang, fxHeart } from "./dfx";
import { fxPage, fxBox } from "./robot";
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

export type Stage = { places: Place[]; fx: FxPlace[]; drone?: import("./story").DroneState };

// ================= the tether-drone short's cast =================
const who = (i: number, o: Outfit) => ({ i, o, okey: JSON.stringify(o) });
const BUY: Outfit = { jacket: "#e8743a", pants: "#3b4a6a", boots: "#2b2630", hat: "hair", hair: "#3a2a22", skin: "#f5c9a0" };
const NB: Outfit = { jacket: "#5aa36a", pants: "#4a4e60", boots: "#5a3b2a", hat: "hair", hair: "#2a1f1c", skin: "#c99067", build: "stout" };
const fx1 = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, rot = 0, soft = false) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h, rot, soft });
/** world point of a canvas point (cx, cy) on a camera-facing card of scale s standing at (x, y, z), nudged toward the camera */
export const onCard = (cam: { x: number; z: number }, x: number, y: number, z: number, cx: number, cy: number, s = 1, fwd = 0.06): [number, number, number] => {
  const dx = cam.x - x, dz = cam.z - z, n = Math.hypot(dx, dz) || 1, rx = dz / n, rz = -dx / n;
  const u = (cx - 300) * SU * s, v = (975 - cy) * SU * s;
  return [x + rx * u + (dx / n) * fwd, y + v, z + rz * u + (dz / n) * fwd];
};
const standP = (cam: CamInfo, out: Stage, i: number, o: Outfit, x: number, y: number, z: number, fo: FrontOpts, t: number, shadow = true) => {
  out.places.push(person(cam, who(i, o), x, y, z, { side: false, mirror: false }, { mode: "stand", ...fo, blink: lidAt(t, i) }, {}));
  if (shadow) blob(out, x, y, z, 1, 0.9);
};
/** horizontal look (-1 left .. 1 right on screen) from a card at (x, z) toward a world point */
const lookAt = (cam: CamInfo, x: number, z: number, p: [number, number, number]) => {
  const dx = p[0] - x, dz = p[2] - z, r = cam.right;
  return Math.max(-1, Math.min(1, (dx * r.x + dz * r.z) / 0.6));
};
/** a canvas hand point that reaches toward a world point (pointing), on the near side */
const pointTo = (cam: CamInfo, x: number, z: number, p: V3, y0 = 1.3): [number, number] => {
  const l = lookAt(cam, x, z, p), up = Math.max(-0.2, Math.min(1, (p[1] - y0) / 4));
  return [300 + 190 * l, 470 - 170 * up];
};
const bottle = (cam: CamInfo, out: Stage, x: number, y: number, z: number, hand: [number, number], s = 1) => {
  const [bx, by, bz] = onCard(cam.pos, x, y, z, hand[0], hand[1] - 55 * s, 1, 0.1);
  fx1(out, "bottle", 200, 320, fxShampoo, bx, by, bz, 0.2 * s, 0.32 * s);
};
const buzz = (out: Stage, p: V3, t: number, s = 0.9) => {
  const k = Math.floor(t * 15) % 3;
  fx1(out, `buzz${k}`, 256, 256, fxShake, p[0], p[1] + 0.05, p[2], s, s, k * 0.5 - 0.5);
};
/** dizzy stars circling the wounded drone */
const dizzy = (out: Stage, p: V3, t: number, s = 1.2) => {
  const u = (t * 0.9) % 1;
  fx1(out, `dz${Math.floor(u * 24)}`, 420, 210, (pp) => fxStars(pp, u), p[0], p[1] + 0.75, p[2], s, s / 2);
};
const zap = (out: Stage, p: V3, t: number, t0: number, s = 1.1, dur = 0.45) => {
  const d = t - t0;
  if (d < 0 || d > dur) return;
  fx1(out, `zap${Math.floor(d * 20) % 4}`, 300, 300, (pp) => fxZap(pp, Math.floor(d * 20) % 4), p[0], p[1], p[2] + 0.1, s, s);
  if (d < 0.3) fx1(out, `zb${Math.floor(d * 30)}`, 500, 500, (pp) => fxBurst(pp, Math.min(1, d * 3.3), "#fff3b0", 10, 30, 190), p[0], p[1], p[2] + 0.05, s * 1.2, s * 1.2);
};
const pow = (out: Stage, p: V3, t: number, t0: number, s = 1.3) => {
  const d = t - t0;
  if (d > 0 && d < 0.3) fx1(out, `pw${Math.floor(d * 30)}`, 512, 512, (pp) => fxPow(pp, d / 0.3), p[0], p[1] + 0.1, p[2] + 0.3, s, s);
  if (d > 0.05 && d < 0.7) { const u = (d - 0.05) / 0.65; fx1(out, `pf${Math.floor(u * 16)}`, 300, 300, (pp) => fxPuff(pp, u), p[0], p[1] - 0.1, p[2] + 0.35, s * 1.1, s * 1.1); }
};
const sparkles = (out: Stage, p: V3, t: number, s = 0.16, spread = 0.3) => {
  for (let i = 0; i < 3; i++) { const u = (t * 1.2 + i * 0.33) % 1, k = Math.sin(u * Math.PI); fx1(out, `sp${Math.floor(k * 10)}`, 256, 256, (pp) => fxSparkle(pp, k), p[0] - spread + spread * i, p[1] + 0.1 * (i % 2), p[2], s, s); }
};
const poof = (out: Stage, p: V3, t: number, t0: number, s = 1) => {
  const d = t - t0;
  if (d > 0 && d < 0.6) { const u = d / 0.6; fx1(out, `pf${Math.floor(u * 16)}`, 300, 300, (pp) => fxPuff(pp, u), p[0], p[1], p[2], s, s * 0.7); }
};
const pop = (d: number, k = 1.1) => (d < 0 ? 0 : d < 0.25 ? Math.sin((d / 0.25) * Math.PI * 0.5) * k : 1);


// ---------------- 1: the hook - the pod comes down on its string ----------------
const hook = (cam: CamInfo, out: Stage, t: number) => {
  const [x, y, z] = BUYER[1], zs = zipAt(1, t)!, landed = t >= POD_LAND1, pod = zs.pod!;
  const H: [[number, number], [number, number]] = landed ? [[130, 340], [470, 340]] : [[200, 470], [420, 560]];
  standP(cam, out, 1, BUY, x, y, z, { expr: landed ? "laugh" : "shock", look: lookAt(cam, x, z, pod), headTilt: landed ? 4 : -7, tilt: landed ? 2 : -2, reach: H }, t);
  buzz(out, zs.p, t, 2.2);
  if (landed) { poof(out, [DROP[0], 0.2, DROP[2] + 0.3], t, POD_LAND1, 1.0); sparkles(out, [DROP[0], 1.3, DROP[2] + 0.2], t, 0.26, 0.5); }
};

// ---------------- 2: hired - the two drones meet in the sky ----------------
const hired = (cam: CamInfo, out: Stage, t: number) => {
  const d = droneAt(2, t)!, zz = zipAt(2, t)!;
  buzz(out, d.p, t, 1.3); buzz(out, zz.p, t + 0.13, 1.3);
  const dt = t - (W.hired - 0.07);
  if (dt > 0) {
    const s = pop(dt), stamp = clamp01((t - W.it + 0.05) / 0.15);
    fx1(out, `deal${Math.round(stamp * 6)}`, 300, 380, (p) => fxContract(p, stamp > 0 ? 0.6 + 0.4 * stamp : 0), 0, 10.0, -1.6, 0.9 * s, 1.14 * s, 0.05 * Math.sin(t * 3));
    if (stamp >= 1) sparkles(out, [0, 10.8, -1.5], t, 0.32, 0.7);
  }
};

// ---------------- 3: years of its own drones ----------------
const years = (cam: CamInfo, out: Stage, t: number) => {
  const d = droneAt(3, t)!;
  buzz(out, d.p, t, 1.2);
  const ds = t - (W.worked - 0.05);
  if (ds > 0) {
    // calendar pages flipping beside it (years going by), no numbers
    const v = Math.floor(ds / 0.22), s = pop(ds);
    const [cx, cy, cz] = [d.p[0] + 0.1, d.p[1] + 1.35, d.p[2]];
    fx1(out, `page${v % 3}`, 256, 320, (p) => fxPage(p, v), cx, cy, cz, 0.85 * s, 1.06 * s, 0.08 * Math.sin(v * 1.7));
  }
  if (at(t, W.y2013)) sparkles(out, [d.p[0], d.p[1] + 0.5, d.p[2]], t, 0.24, 0.6);
};

// ---------------- 4: an outside drone company ----------------
const outside = (cam: CamInfo, out: Stage, t: number) => {
  const d = droneAt(4, t)!, zz = zipAt(4, t);
  buzz(out, d.p, t, 1.2);
  if (zz) {
    buzz(out, zz.p, t + 0.2, 1.3);
    if (t < 12.8) { const u = clamp01((t - 11.8) / 1.0); fx1(out, `sw${Math.floor(u * 10)}`, 300, 300, (p) => fxPuff(p, 0.2 + 0.6 * u), zz.p[0] + 1.2, zz.p[1] + 0.1, zz.p[2], 1.1, 1.1, 0, true); }
  }
  const db = t - (W.outside - 0.05);
  if (db > 0) { const s = pop(db, 1.25); fx1(out, "bang", 200, 320, fxBang, HEX4[0] - 0.1, HEX4[1] + 1.05, HEX4[2], 0.42 * s, 0.67 * s, -0.12); }
  if (at(t, W.zipline)) sparkles(out, [ZIP4[0], ZIP4[1] + 0.8, ZIP4[2]], t, 0.24, 0.6);
};

// ---------------- 5: cruising over the rooftops ----------------
const cruise = (cam: CamInfo, out: Stage, t: number) => {
  const zz = zipAt(5, t)!;
  buzz(out, zz.p, t, 1.6);
  if (at(t, W.orders)) { const [bx, by, bz] = [zz.p[0] + 0.2, zz.p[1] - 1.25, zz.p[2]]; const s = pop(t - W.orders); fx1(out, "box", 512, 512, (p) => fxBox(p, 0), bx, by, bz, 0.9 * s, 0.9 * s); }
};

// ---------------- 6: way up there... down comes the pod ----------------
const tether = (cam: CamInfo, out: Stage, t: number) => {
  const zz = zipAt(6, t)!, [x, y, z] = BUYER[6], landed = t >= POD_LAND6, dropping = t >= POD_DROP6;
  if (!dropping) buzz(out, zz.p, t, 7.5);
  // a few clouds between the walk and the drone, drifting (scale for the height)
  for (const [cx, cy, cz, w, sd] of [[-14, 30, -8, 16, 1], [6, 40, 4, 20, 2], [-2, 22, -14, 12, 3]] as [number, number, number, number, number][])
    fx1(out, `cloud${sd}`, 512, 256, (p) => fxCloud(p, sd), cx + (t - 17) * 0.8, cy, cz, w, w / 2, 0, true);
  {
    standP(cam, out, 1, BUY, x, y, z, { expr: landed ? "grin" : "shock", look: dropping ? lookAt(cam, x, z, zz.pod!) : 0.2, headTilt: landed ? 3 : -8, reach: landed ? [[200, 560], [440, 470]] : [[170, 440], [430, 440]] }, t);
  }
  if (landed) { poof(out, [DROP[0], 0.25, DROP[2] + 0.3], t, POD_LAND6, 1.0); sparkles(out, [DROP[0] + 0.3, 1.4, DROP[2] + 0.2], t, 0.2, 0.4); }
};

// ---------------- 7: last month: the old drone onto the garage ----------------
const crash = (cam: CamInfo, out: Stage, t: number) => {
  const d = droneAt(7, t)!, [bx, by, bz] = BUYER[7], [nx, ny, nz] = NEIGH[7], hit = t >= HIT_T, landed = t >= LAND_T;
  const bH: [[number, number], [number, number]] = landed ? [[130, 330], [470, 330]] : [[210, 560], [455, 450]];
  standP(cam, out, 1, BUY, bx, by, bz, { expr: landed ? "shock" : "nervous", look: lookAt(cam, bx, bz, d.p), tilt: landed ? -3 : 2 * Math.sin(t * 3), headTilt: landed ? 0 : -4, reach: bH }, t);
  standP(cam, out, 2, NB, nx, ny, nz, { expr: landed ? "shock" : hit ? "nervous" : "neutral", look: lookAt(cam, nx, nz, d.p), headTilt: -3, reach: landed ? [[150, 340], [450, 340]] : undefined }, t);
  if (!landed) buzz(out, d.p, t, 1.3);
  dizzy(out, d.p, t, landed ? 1.6 : 1.2);
  zap(out, [HIT[0], HIT[1] + 0.25, HIT[2]], t, HIT_T, 1.4);
  pow(out, REST, t, LAND_T, 1.6);
};

// ---------------- 8: ...after delivering shampoo ----------------
const shampoo = (cam: CamInfo, out: Stage, t: number) => {
  const [x, y, z] = BUYER[8], up = at(t, W.shampoo);
  const hand: [number, number] = up ? [470, 300] : [445, 455];
  standP(cam, out, 1, BUY, x, y, z, { expr: up ? "stern" : "neutral", look: up ? 0 : 0.4, headTilt: up ? -2 : 3, reach: [[210, 560], hand] }, t);
  bottle(cam, out, x, y, z, hand, up ? 1.25 : 1.1);
  if (up) { const [qx, qy, qz] = onCard(cam.pos, x, y, z, hand[0], hand[1] - 190, 1, 0.14); sparkles(out, [qx, qy, qz], t, 0.12, 0.16); }
};

// ---------------- 9: snacks on a string: yes or no? ----------------
const ending = (cam: CamInfo, out: Stage, t: number) => {
  const [x, y, z] = BUYER[9], send = at(t, W.send), zz = zipAt(9, t)!;
  standP(cam, out, 1, BUY, x, y, z, { expr: send ? "laugh" : at(t, W.yes) ? "grin" : "smile", look: send ? 0 : 0.35, headTilt: send ? 0 : 5, reach: [[215, 600], [385, 600]] }, t);
  const [gx, gy, gz] = onCard(cam.pos, x, y, z, 300, 650, 1, 0.16);
  fx1(out, "box", 512, 512, (p) => fxBox(p, 0), gx, gy, gz, 0.62, 0.62);
  buzz(out, zz.p, t, 1.7);
  const dy = t - (W.yes - 0.05);
  if (dy > 0 && !send) { const s = pop(dy); const [qx, qy, qz] = onCard(cam.pos, x, y, z, 120, 140, 1, 0.1); fx1(out, "q", 200, 300, fxQ, qx, qy, qz, 0.24 * s, 0.36 * s, -0.15); }
  if (send) { const u = (t - W.send) % 1.2 / 1.2; const [hx, hy, hz] = onCard(cam.pos, x, y, z, 470, 230 - 240 * u, 1, 0.1); fx1(out, "heart", 256, 256, fxHeart, hx, hy, hz, 0.2 * Math.sin(u * Math.PI) + 0.05, 0.2 * Math.sin(u * Math.PI) + 0.05); }
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  [hook, hired, years, outside, cruise, tether, crash, shampoo, ending][id - 1](cam, out, t);
  return out;
};
export { FPS };
