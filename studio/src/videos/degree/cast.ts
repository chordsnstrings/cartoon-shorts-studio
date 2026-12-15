// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, FrontOpts, SideOpts } from "./toon";
import { FPS, SHOTS, W, smooth, clamp01, at, M, MON, ROOM, BOOKS, CAMPUS, STAGE_Y } from "./story";
import { fxSparkle, fxPow, fxWaves, fxWeb } from "./robot";
import { fxSweat, fxHeart } from "./duo_fx";
import { fxQ, fxRings, fxPlane } from "./emma_fx";
import { fxDiploma, fxCap, fxConfetti, fxBars, fxSheet, fxCue, fxSay, fxHalo, fxLemon, fxBurstLines, fxBack, fxTell } from "./dgfx";
import { drawRobot, RobotPose } from "./agent";
import { GUY, GUY_GOWN, PROF, DEAN } from "./outfits";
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
const GRAD: Partial<RobotPose> = { gown: "#3f56a8", grad: true };
const robot = (cam: CamInfo, out: Stage, p: V3, dy: number, P: RobotPose, t: number, seed: number, sc = ROBOT_S) => {
  const d = cam.pos.distanceTo(tmp.set(p[0], p[1] + 0.8, p[2])) / sc, [w, h, k] = tier(d);
  const pose: RobotPose = { light: light2D(cam, false), blink: P.face === "closed" || P.face === "wink" ? 0 : lidAt(t, 70 + seed) > 0.6 ? 1 : 0, ...P };
  out.places.push({ key: "robot|" + fkey(pose), x: p[0], y: p[1] + dy, z: p[2], scale: sc, size: [w, h, k], draw: (pp) => drawRobot(pp, pose) });
  blob(out, p[0], p[1], p[2], (0.9 * sc) / ROBOT_S, 0.9);
};
/** typing near arm: reaching screen-right to the keyboard, elbow jitter */
const mash = (t: number, rate = 14, amp = 1): Partial<RobotPose> => ({ ra: 78 + 6 * amp * Math.sin(t * rate), re: 14 + 14 * amp * Math.abs(Math.sin(t * rate * 0.5 + 1)), la: 30 + 5 * amp * Math.sin(t * rate * 0.8 + 2), le: 40 });
const man = (cam: CamInfo, out: Stage, p: V3, i: number, o: Outfit, okey: string, fo: FrontOpts, t: number, swaps: number[] = [], sc = MAN, dy = 0) => {
  out.places.push(person(cam, { i, o, okey }, p[0], p[1] + dy, p[2], { side: false, mirror: false }, { mode: "stand", blink: lidAt(t, i, swaps), ...fo }, {}, sc));
  blob(out, p[0], p[1], p[2], sc);
};
/** held at the chest of a card: a fx card centred on canvas point (cx, cy) */
const held = (cam: CamInfo, out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, p: V3, cx: number, cy: number, sc: number, w: number, rot = 0, fwd = 0.08) => {
  const c = onCard(cam.pos, p[0], p[1], p[2], cx, cy, sc, fwd); fx1(out, key, cw, ch, draw, c[0], c[1], c[2], w, (w * ch) / cw, rot); return c;
};
const CAPC = ["#3f56a8", "#a83238", "#3f8a78", "#f2a93a"];
/** mortarboards thrown up behind the cast + confetti raining behind them (never between the lens and a face) */
const party = (cam: CamInfo, out: Stage, t: number, caps: number, conf: number, t0 = 0, up = 5.4) => {
  for (let i = 0; i < caps; i++) {
    const T = 1.9, u = (((t - t0) / T + hh(i, 3)) % 1 + 1) % 1, x = -1.75 + (3.5 * (i + 0.5)) / caps + 0.2 * hh(i, 5), y = STAGE_Y + 1.5 + up * u * (1 - u) * (0.75 + 0.35 * hh(i, 7));
    fx1(out, `cap|${i % 4}`, 256, 220, (p) => fxCap(p, CAPC[i % 4]), CAMPUS + x, y, -2.0 - 0.3 * hh(i, 9), 0.5, 0.43, Math.sin(u * 5 + i) * 0.9);
  }
  for (let i = 0; i < conf; i++) {
    const u = ((t * (0.28 + 0.1 * hh(i, 2)) + hh(i, 1)) % 1 + 1) % 1, x = -1.9 + 3.8 * hh(i, 4) + 0.12 * Math.sin(t * 3 + i);
    fx1(out, `conf${i % 6}`, 64, 32, (p) => fxConfetti(p, i), CAMPUS + x, STAGE_Y + 3.3 - 3.2 * u, -1.5 - 0.8 * hh(i, 6), 0.1, 0.05 * (0.4 + 0.6 * Math.abs(Math.sin(t * 6 + i))), t * 2 + i);
  }
};
/** two rows of seated graduates seen from behind, below the stage edge (fills the lower third, faces never covered) */
const audience = (cam: CamInfo, out: Stage, t: number) => {
  for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) {
    const k = r * 5 + i, x = -1.05 + i * 0.5 + r * 0.22, z = 1.3 + r * 0.42, dy = 0.02 * Math.sin(t * 5 + k * 1.7);
    fx1(out, `gback${k % 4}`, 300, 300, (p) => fxBack(p, k % 4), CAMPUS + x, 0.8 + dy, z, 0.56, 0.56, 0.05 * Math.sin(t * 2.4 + k));
  }
};
const hearts = (cam: CamInfo, out: Stage, t: number, t0: number, c: V3, n: number, r: number, sz = 0.16) => {
  for (let i = 0; i < n; i++) { const u = (t - t0) * 0.7 - i * 0.22; if (u < 0) continue; const v = u % 1, lat = (i % 2 ? 1 : -1) * (r + 0.08 * Math.sin(v * 7 + i)), k = Math.min(1, v * 6) * (v > 0.85 ? (1 - v) / 0.15 : 1);
    fx1(out, "heart", 256, 256, (p) => fxHeart(p), c[0] + cam.right.x * lat, c[1] + 0.75 * v, c[2] + cam.right.z * lat, sz * k, sz * k, 0.2 * Math.sin(t * 4 + i)); }
};

// ---------------- 1: hook: a robot in cap and gown with a diploma; nobody noticed ----------------
const hook = (cam: CamInfo, out: Stage, t: number) => {
  const nb = at(t, W.nobody), hop = nb ? 0 : 0.1 * Math.abs(Math.sin(t * 7));
  party(cam, out, t, 9, 26, 0, 3.6); audience(cam, out, t);
  const clap = Math.sin(t * 17) * 16;
  man(cam, out, M.dean1, 3, DEAN, "dean", { expr: nb ? "smile_closed" : "grin", reach: [[262 - clap, 520], [338 + clap, 520]], headTilt: 3 * Math.sin(t * 4) }, t);
  man(cam, out, M.guy1, 5, GUY_GOWN, "guyg", nb ? { expr: "nervous", look: -0.9, reach: [null, [402, 470]] } : { expr: "shock", look: -0.9, reach: [[190, 470], [410, 470]], headTilt: 3 * Math.sin(t * 9), ...(t < 1 ? { blink: 0 } : {}) }, t, [W.nobody]);
  robot(cam, out, M.bot1, hop, { ...BOT, ...GRAD, la: 42, le: 80, ra: 42, re: -80, face: at(t, W.noticed) ? "wink" : nb ? "smug" : "star", head: nb ? 8 : 7 * Math.sin(t * 7), sway: nb ? 0 : 4 * Math.sin(t * 7) }, t, 1);
  const c = held(cam, out, "dip", 420, 300, fxDiploma, [M.bot1[0], M.bot1[1] + hop, M.bot1[2]], 300, 782, ROBOT_S, 0.62, 0.05 * Math.sin(t * 7));
  if (at(t, W.degree) && t < W.nobody) sparkRing(cam, out, t, c, 0.46, 6, 0.16, W.degree);
  if (at(t, W.noticed)) { const s = onCard(cam.pos, M.bot1[0], M.bot1[1], M.bot1[2], 420, 520, ROBOT_S, 0.12), k = pop(t - W.noticed + 0.04); fx1(out, `sp${Math.round(8)}`, 256, 256, (p) => fxSparkle(p, 0.8), s[0], s[1], s[2], 0.2 * k, 0.2 * k, t * 2);
    const sw = onCard(cam.pos, M.guy1[0], M.guy1[1], M.guy1[2], 165, 215, MAN, 0.1); fx1(out, "sweat", 128, 160, fxSweat, sw[0], sw[1] - 0.15 * ((t * 1.2) % 1), sw[2], 0.09, 0.11); }
};

// ---------------- 2: he enrols; the agent pops in and takes the keyboard ----------------
const enrol = (cam: CamInfo, out: Stage, t: number) => {
  const go = at(t, W.then), bo = at(t, W.ai2 - 0.25);
  if (!go) {
    const tp = Math.sin(t * 15);
    man(cam, out, M.guy2, 5, GUY, "guy", { expr: at(t, W.online) ? "grin" : "smile", look: 0.7, reach: [[240, 560 + 10 * tp], [430, 545 - 12 * tp]], headTilt: 3 }, t, [W.online]);
    if (at(t, W.joined)) { const k = pop(t - W.joined + 0.04); fx1(out, "cap|0", 256, 220, (p) => fxCap(p, CAPC[0]), ROOM + 0.28, 2.1 + 0.03 * Math.sin(t * 5), -1.0, 0.5 * k, 0.43 * k, -0.12); sparkRing(cam, out, t, [ROOM + 0.28, 2.1, -0.95], 0.36, 4, 0.12, W.joined); }
    return;
  }
  const u = smooth((t - W.then) / 0.32), gx = M.guy2[0] + (M.guy2b[0] - M.guy2[0]) * u, hopg = 0.22 * Math.sin(Math.PI * u);
  man(cam, out, [gx, 0, M.guy2b[2]], 5, GUY, "guy", u < 1 ? { expr: "grin", reach: [[180, 430], [420, 430]] } : { expr: at(t, W.work) ? "lick" : "smile_closed", prop: "icecream", headTilt: 4 * Math.sin(t * 2.2) }, t, [W.work], MAN, hopg);
  if (u >= 1) out.places[out.places.length - 1].mirror = true; // cone in the inner hand
  if (bo) {
    const d = t - W.ai2 + 0.3, dy = 0.5 * Math.max(0, 1 - d / 0.22) ** 2;
    robot(cam, out, M.bot2, dy, { ...BOT, ...mash(t, 22, 1.5), face: at(t, W.work) ? "star" : "happy", look: 8, head: 5 * Math.sin(t * 8), sway: 4 + 2 * Math.sin(t * 9) }, t, 1);
    if (d < 0.5) powAt(out, t, W.ai2 - 0.28, [M.bot2[0], 0.95, M.bot2[2] - 0.15], 1.5);
    if (at(t, W.ai2 + 0.2)) sparkRing(cam, out, t, [ROOM + MON.x, MON.y, MON.z + 0.12], 0.62, 6, 0.13, W.ai2);
  }
};

// ---------------- 3: act like a below-average student -> typos ----------------
const average = (cam: CamInfo, out: Stage, t: number) => {
  if (at(t, W.so - 0.06)) {
    const c: V3 = [ROOM + MON.x, MON.y, MON.z + 0.05];
    if (at(t, W.typos)) { powAt(out, t, W.typos - 0.04, [c[0] + 0.2, c[1] + 0.2, c[2]], 0.3); }
    return;
  }
  const be = at(t, W.below), ac = at(t, W.act);
  man(cam, out, M.guy2b, 5, GUY, "guy", { expr: be ? "grin" : "smile", look: -0.8, reach: [ac ? [150, 452 + 12 * Math.sin(t * 10)] : [215, 560], [402, 590]], headTilt: -3 }, t, [W.below]);
  const st = at(t, W.student);
  robot(cam, out, M.bot2, 0, be ? { ...BOT, ...mash(t, 5, 0.6), face: st ? "droop" : "spiral", look: t * 6, cap: st, head: st ? 12 + 2 * Math.sin(t * 2) : -6, sway: st ? -5 : 0 } : { ...BOT, ...mash(t, 3, 0.2), la: 14, face: ac ? "dots" : "happy", head: ac ? 8 : 0 }, t, 1);
  if (at(t, W.instr)) { const k = pop(t - W.instr + 0.04), v = q2(clamp01((t - W.below + 0.1) / 0.25), 8), c: V3 = [ROOM + 0.14, 2.2 + 0.02 * Math.sin(t * 3), -0.75]; fx1(out, `bars${v}`, 440, 420, (p) => fxBars(p, v), c[0], c[1], c[2], 0.86 * k, 0.82 * k); }
};

// ---------------- 4: the professor loves the essay; the author peeks over the desk ----------------
const prof = (cam: CamInfo, out: Stage, t: number) => {
  const lv = at(t, W.loved), hu = at(t, W.human), rf = at(t, W.refresh), P = M.prof4, sw = 5 * Math.sin(t * (hu ? 3.2 : 2));
  man(cam, out, P, 4, PROF, "prof", hu ? { expr: rf ? "relief_open" : "relief", reach: [[238, 560], [352, 540]], headTilt: sw, tilt: sw * 0.4 } : { expr: lv ? "grin" : "smile", look: 0, reach: [[232, 575], [368, 575]], headTilt: sw }, t, [W.loved, W.human]);
  const ey = at(t, W.essay);
  held(cam, out, `sheet${ey ? 1 : 0}`, 300, 380, (p) => fxSheet(p, ey), P, 300, 590, MAN, 0.42, hu ? 0.12 + 0.05 * Math.sin(t * 3.2) : -0.05);
  if (lv) hearts(cam, out, t, W.loved, [P[0], 1.6, P[2] - 0.05], 8, 0.34, 0.2);
  // the robot behind her desk: pops up on "human", shrugs innocently
  if (hu) { const u = smooth((t - W.human + 0.1) / 0.3), yy = -0.75 * (1 - u); robot(cam, out, [M.bot4[0], 0.12, M.bot4[2]], yy, { ...BOT, la: 20, le: 20, ra: 132, re: 12, face: rf ? "wink" : "smug", head: 6 * Math.sin(t * 3) }, t, 1); }
  if (rf) { const k = pop(t - W.refresh + 0.04, 1.2); fx1(out, "lemon", 260, 340, fxLemon, P[0] + 0.62, 2.1 + 0.03 * Math.sin(t * 5), P[2] - 0.2, 0.4 * k, 0.52 * k, 0.08); sparkRing(cam, out, t, [P[0] + 0.62, 2.1, P[2] - 0.15], 0.34, 5, 0.12, W.refresh); }
};

// ---------------- 5: the video exam: the agent hides beside the desk with cue cards ----------------
const exam = (cam: CamInfo, out: Stage, t: number) => {
  const li = at(t, W.listened), rd = at(t, W.read), ld = at(t, W.loud);
  const tk = Math.floor(t * 8) % 2;
  man(cam, out, M.guy5, 5, GUY, "guy", rd ? { expr: tk ? "grin" : "smile", look: 0.95, reach: [[222, 590], [380, 590]], headTilt: 4 } : { expr: "nervous", look: at(t, W.exams + 0.5) ? 0.95 : 0.4, reach: [[222, 590], [380, 590]] }, t, [W.read]);
  const c = [ROOM + MON.x, MON.y, MON.z + 0.1] as V3;
  if (at(t, W.exams + 0.35)) {
    const u = smooth((t - W.exams - 0.35) / 0.4), p: V3 = [M.bot5[0] + 0.5 * (1 - u), 0, M.bot5[2]];
    robot(cam, out, p, 0, { ...BOT, la: rd ? 62 : 20, le: rd ? 40 : 20, ra: li && !rd ? 140 : 14, re: li && !rd ? -78 : 14, face: li && !rd ? "dots" : rd ? "smug" : "squint", look: -10, head: li && !rd ? -10 : -4, sway: -4 }, t, 1);
    if (li && !rd) for (let i = 0; i < 2; i++) { const v = ((t - W.listened) * 1.6 + i * 0.5) % 1, a = v; fx1(out, `ring${Math.floor(v * 8)}`, 256, 256, (pp) => fxRings(pp, Math.floor(v * 8) / 8), c[0] + 0.32 + 0.2 * a, 1.28, M.bot5[2] - 0.2, 0.34, 0.34); }
    if (at(t, W.he)) { const k = pop(t - W.he + 0.04), n = at(t, W.loud) ? 3 : at(t, W.answers) ? 2 : 1, h = onCard(cam.pos, p[0], 0, p[2], 180, 760, ROBOT_S, 0.1); fx1(out, `cue${n}`, 380, 270, (pp) => fxCue(pp, n), h[0] + 0.02, h[1], h[2], 0.6 * k, 0.43 * k, 0.07 + 0.03 * Math.sin(t * 6)); }
  }
  if (rd) { const k = pop(t - W.read + 0.04), n = ld ? 3 : at(t, W.answers) ? 2 : 1; fx1(out, `say${n}`, 380, 320, (pp) => fxSay(pp, n, true), M.guy5[0] + 0.5, 2.2 + 0.02 * Math.sin(t * 5), M.guy5[2] - 0.15, 0.66 * k, 0.56 * k); }
  if (!rd) { const s = onCard(cam.pos, M.guy5[0], 0, M.guy5[2], 435, 205, MAN, 0.1), v = (t * 1.1) % 1; fx1(out, "sweat", 128, 160, fxSweat, s[0], s[1] - 0.2 * v, s[2], 0.1, 0.125); }
};

// ---------------- 6: did you use AI? it lied (its antenna grows through the halo) ----------------
const lie = (cam: CamInfo, out: Stage, t: number) => {
  const ai = at(t, W.ai3), ld = at(t, W.lied), g = ld ? Math.round(185 * smooth((t - W.lied + 0.06) / 0.35) / 5) * 5 : 0;
  robot(cam, out, M.bot2, 0, ld ? { ...BOT, la: 14, le: 14, ra: 80, re: 12, face: "smug", head: 3 * Math.sin(t * 6), ant: g } : ai ? { ...BOT, la: 14, le: 14, ra: 80 + 2 * Math.sin(t * 20), re: 12, face: "wide", head: 4 * Math.sin(t * 16), look: 0 } : { ...BOT, ra: 70, re: 20, face: "dots", head: 6 }, t, 1);
  if (ai && !ld) { const s = onCard(cam.pos, M.bot2[0], 0, M.bot2[2], 420, 470, ROBOT_S, 0.1), v = (t * 1.6) % 1; fx1(out, "sweat", 128, 160, fxSweat, s[0], s[1] - 0.2 * v, s[2], 0.1, 0.125); }
  if (ld) { const k = pop(t - W.lied - 0.05); if (k > 0) held(cam, out, "halo", 256, 128, fxHalo, M.bot2, 300, 400, ROBOT_S, 0.46 * k, 0.06, -0.04); }
};

// ---------------- 7: 22 classes, a real diploma; then he confesses: never studied ----------------
const bookTop = (n: number): V3 => [CAMPUS + BOOKS.x, STAGE_Y + BOOKS.h * n, BOOKS.z];
const confess = (cam: CamInfo, out: Stage, t: number) => {
  const re = at(t, W.real), co = at(t, W.confessed), nv = at(t, W.never), P = M.guy7;
  if (re && !co) party(cam, out, t, 6, 18, W.real);
  audience(cam, out, t);
  man(cam, out, M.dean7, 3, DEAN, "dean", co ? { expr: "shock", look: 0.9, reach: [[196, 470], [404, 470]], headTilt: -3 } : { expr: re ? "grin" : "smile", look: 0.6, reach: re ? [[262 - 14 * Math.sin(t * 17), 520], [338 + 14 * Math.sin(t * 17), 520]] : undefined }, t, [W.real, W.confessed]);
  const hop = re && !co ? 0.07 * Math.abs(Math.sin(t * 7)) : 0;
  man(cam, out, P, 5, GUY_GOWN, "guyg", nv ? { expr: "nervous", look: 0, reach: [[178, 500], [422, 500]], headTilt: 6 } : co ? { expr: "nervous", look: -0.8, reach: [[232, 590], [368, 590]], tilt: 2 } : re ? { expr: "laugh", reach: [[226, 590], [374, 590]], headTilt: 4 * Math.sin(t * 7) } : { expr: "smile", look: 0.9 }, t, [W.real, W.confessed, W.never], MAN, hop);
  if (re) { const k = pop(t - W.real + 0.04); if (nv) held(cam, out, "dip", 420, 300, fxDiploma, P, 150, 570, MAN, 0.44, 0.22); else held(cam, out, "dip", 420, 300, fxDiploma, [P[0], P[1] + hop, P[2]], 300, 610, MAN, 0.58 * k, 0.04 * Math.sin(t * 7)); }
  if (at(t, W.diploma) && !co) sparkRing(cam, out, t, onCard(cam.pos, P[0], P[1], P[2], 300, 610, MAN, 0.12), 0.45, 6, 0.14, W.diploma);
  if (at(t, W.later)) powAt(out, t, W.later - 0.04, [bookTop(22)[0], bookTop(22)[1] + 0.1, bookTop(22)[2] + 0.2], 0.5);
  if (co) { const s = onCard(cam.pos, P[0], P[1], P[2], 440, 220, MAN, 0.1), v = (t * 1.2) % 1; fx1(out, "sweat", 128, 160, fxSweat, s[0], s[1] - 0.2 * v, s[2], 0.1, 0.125); }
  if (co) { const k = pop(t - W.confessed + 0.04, 1.2); fx1(out, "tell", 380, 320, fxTell, P[0] + 0.5, STAGE_Y + 2.12 + 0.02 * Math.sin(t * 5), P[2] - 0.3, 0.95 * k, 0.8 * k); }
  if (nv) { // cobwebs on the pile of books nobody opened
    const k = pop(t - W.never + 0.04), b = bookTop(22); fx1(out, "web", 256, 256, fxWeb, b[0] - 0.12, b[1] - 0.14, b[2] + 0.26, 0.42 * k, 0.42 * k); fx1(out, "web", 256, 256, fxWeb, b[0] + 0.1, b[1] - 0.72, b[2] + 0.26, 0.34 * k, 0.34 * k, 1.57); }
};

// ---------------- 8: should he keep the degree? a tug of war ----------------
const ending = (cam: CamInfo, out: Stage, t: number) => {
  const sd = at(t, W.send), pull = 0.07 * Math.sin(t * 8), G = M.guy8, B = M.bot8;
  party(cam, out, t, 4, 14); audience(cam, out, t);
  man(cam, out, [G[0] + pull, G[1], G[2]], 5, GUY_GOWN, "guyg", { ...(sd ? { blink: 0 } : {}), expr: sd ? "smile" : "pained", look: sd ? 0 : 0.9, reach: [[330, 600], [440, 590]], tilt: sd ? 0 : -6 + 60 * pull * 0.4 }, t, [W.send]);
  const wv = sd ? { ra: 150 + 18 * Math.sin((t - W.send) * 10), re: -18 } : { ra: 20, re: 20 };
  robot(cam, out, [B[0] + pull, B[1], B[2]], 0, { ...BOT, ...GRAD, la: 70, le: 14, ...wv, face: sd ? "happy" : "squint", look: -8, head: sd ? 5 : 4, sway: sd ? 0 : 5 }, t, 1);
  const c: V3 = [(G[0] + B[0]) / 2 + pull + 0.0, STAGE_Y + 0.76, -0.28];
  fx1(out, "dip", 420, 300, fxDiploma, c[0], c[1], c[2], 0.62, 0.44, 0.05 * Math.sin(t * 8));
  const k = at(t, W.should) ? pop(t - W.should + 0.04, 1.2) : 0; if (k) fx1(out, "q", 256, 256, fxQ, c[0] - pull, STAGE_Y + 1.86 + 0.03 * Math.sin(t * 5), -0.6, 0.62 * k, 0.62 * k, 0.1 * Math.sin(t * 4));
  if (at(t, W.degree2) && !sd) { const v = q2(clamp01((t - W.degree2) / 0.5), 8); if (v < 1) fx1(out, `bl${v}`, 256, 256, (p) => fxBurstLines(p, v), c[0], c[1], c[2] - 0.05, 1.1, 1.1); }
  if (sd) { const u = clamp01((t - W.send) / 1.3), x = -0.2 + 1.2 * u, y = STAGE_Y + 2.2 + 0.5 * u; fx1(out, "plane", 256, 256, fxPlane, CAMPUS + x, y, -0.9, 0.42, 0.42, 0.1 + 0.15 * Math.sin(t * 5)); }
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  [hook, enrol, average, prof, exam, lie, confess, ending][id - 1](cam, out, t);
  return out;
};
export { FPS, smooth };
void viewOf; void beside; void fxWaves;
