// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, INK, rrect } from "./toon";
import { FPS, SHOTS, W, smooth, clamp01, at, ROOM, BRIDE, GROOM, GUESTS, SINGER, LEAD_DESK, MOM, DAD, BABY, HUMAN, COURIER, HUMAN_END, DESK, MON, CRADLE, ARCH, chipX, animT, pausedAt } from "./story";
import { fxSparkle, fxShake, fxPow, fxWaves, fxZzz, fxWeb, fxLoading, fxNoWifi } from "./robot";
import { fxSweat } from "./duo_fx";
import { drawRobot, RobotPose, fxConfetti, fxMusic } from "./agent";
import { fxHeartW, fxChat, fxChipW, fxFail, fxPoem, fxEnvelope, fxPause, fxRsvp, fxPetal } from "./wfx";
import { fxBurst } from "./toon";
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

// ================= the arcade short's cast =================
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


// ---------------- the robots: AI agents dressed for a wedding ----------------
const ROBOT_S = 1.15, MAN = 0.9;
const BRIDE_P: RobotPose = { la: 10, le: 20, ra: 40, re: 60, apron: false, veil: true, bouquet: true, tint: "#ff8fb0" };
const GROOM_P: RobotPose = { la: 10, le: 20, ra: 10, re: 20, apron: false, tux: true, tint: "#57e4dd" };
const TINTS = ["#ffd23c", "#57c4bd", "#b6ff7a", "#ff9a3c", "#8f7bff", "#7ff6ff", "#ff6f91", "#ffe066"];
const guestP = (i: number): RobotPose => ({ la: 10, le: 20, ra: 10, re: 20, apron: false, tint: TINTS[i % TINTS.length], tux: i % 3 === 1 });
/** a robot card (design 600 x 1000, ~1.43 m tall at ROBOT_S) */
const robot = (cam: CamInfo, out: Stage, p: V3, y: number, P: RobotPose, t: number, seed: number, sc = ROBOT_S) => {
  const d = cam.pos.distanceTo(tmp.set(p[0], y + 0.8, p[2])) / sc, [w, h, k] = tier(d);
  const pose: RobotPose = { light: light2D(cam, false), blink: P.face === "closed" || P.face === "heart" || P.face === "star" ? 0 : lidAt(t, 70 + seed) > 0.6 ? 1 : 0, ...P };
  out.places.push({ key: "robot|" + fkey(pose), x: p[0], y, z: p[2], scale: sc, size: [w, h, k], draw: (pp) => drawRobot(pp, pose) });
  if (y < 0.1) blob(out, p[0], y, p[2], 0.9 * sc / ROBOT_S, 0.9);
};
const HUMAN_O: Outfit = { jacket: "#3f8f86", pants: "#3b3f52", boots: "#4a3020", hat: "hair", hair: "#3a2a20", build: "adult" };
const human = (cam: CamInfo, out: Stage, p: V3, fo: FrontOpts, t: number, swaps: number[] = []) => {
  out.places.push(person(cam, { i: 3, o: HUMAN_O, okey: "boss" }, p[0], p[1], p[2], { side: false, mirror: false }, { mode: "stand", blink: lidAt(t, 3, swaps), ...fo }, {}, MAN));
  blob(out, p[0], p[1], p[2], MAN);
};
/** cheering: both arms up, alternating pumps */
const cheer = (t: number, ph = 0): Partial<RobotPose> => ({ la: 140 + 18 * Math.sin(t * 9 + ph), le: -20, ra: 140 + 18 * Math.sin(t * 9 + ph + 2), re: -20 });
const dance = (t: number, ph = 0) => ({ sway: 6 * Math.sin(t * 5 + ph), head: 6 * Math.sin(t * 5 + ph + 1), step: Math.sin(t * 5 + ph) });
const hop = (t: number, ph = 0, a = 0.03) => a * Math.abs(Math.sin(t * 5 + ph));
const couple = (cam: CamInfo, out: Stage, t: number, wave = false) => {
  const d1 = dance(t, 0), d2 = dance(t, 1.2);
  robot(cam, out, BRIDE, hop(t), { ...BRIDE_P, ...d1, face: "heart", ...(wave ? { la: 140 + 20 * Math.sin(t * 8), le: -10 } : {}) }, t, 1);
  robot(cam, out, GROOM, hop(t, 1.2), { ...GROOM_P, ...d2, face: "heart", ...(wave ? { ra: 150 + 18 * Math.sin(t * 8 + 1), re: -20 } : { ra: 30, re: 40 }) }, t, 2);
};
const guests = (cam: CamInfo, out: Stage, t: number, skip: number[] = [], mood: "cheer" | "chat" = "cheer") => {
  GUESTS.forEach((g, i) => {
    if (skip.includes(i)) return;
    const P = guestP(i), ph = i * 1.7;
    const pose: RobotPose = mood === "cheer" ? { ...P, ...cheer(t, ph), face: i % 2 ? "star" : "happy", head: 5 * Math.sin(t * 6 + ph) }
      : { ...P, la: 20, le: 30, ra: 70 + 10 * Math.sin(t * 7 + ph), re: 60, phone: true, face: i % 3 ? "happy" : "dots", head: 4 * Math.sin(t * 3 + ph) };
    robot(cam, out, g, mood === "cheer" ? hop(t, ph, 0.04) : 0, pose, t, 10 + i);
  });
};
/** confetti + petals falling over the aisle (never near the lens) */
const confetti = (cam: CamInfo, out: Stage, t: number, n = 14, burst = -1) => {
  for (let j = 0; j < n; j++) {
    const u = (t * 0.32 + hh(j, 3)) % 1, x = ROOM + (hh(j, 5) - 0.5) * 3.2, z = -2.0 + hh(j, 7) * 2.2;
    const y = 3.0 - 2.9 * u + (burst >= 0 && t > burst ? 0 : 0);
    const dx = cam.pos.x - x, dz = cam.pos.z - z; if (Math.hypot(dx, dz) < 1.6) continue;
    const k = j % 3 === 0;
    if (k) fx1(out, `petal${j % 5}`, 256, 256, (p) => fxPetal(p, j % 5), x + 0.08 * Math.sin(t * 3 + j), y, z, 0.13, 0.13, t * 2 + j);
    else fx1(out, `conf${j % 6}`, 512, 512, (p) => fxConfetti(p, j % 6), x + 0.1 * Math.sin(t * 2 + j), y, z, 0.6, 0.6, t * 1.5 + j);
  }
};
/** a pop-in scale for an fx born at t0 */
const born = (t: number, t0: number, k = 1.15) => pop(t - t0 + 0.04, k);

// ---------------- 1: hook: the robot couple under the arch, guests cheering, confetti ----------------
const hook = (cam: CamInfo, out: Stage, t: number) => {
  couple(cam, out, t);
  guests(cam, out, t, [2, 3, 6, 7]);
  confetti(cam, out, t, 26);
  // "supposed to design computer chips": a chip icon over the groom's shoulder ... flicked away on "so they threw"
  if (at(t, W.design) && t < W.threw + 0.6) {
    const kk = born(t, W.design), fly = at(t, W.threw) ? smooth((t - W.threw) / 0.5) : 0;
    const c = beside(cam, [GROOM[0], 0, GROOM[2]], 0.55 + 1.4 * fly, 2.15 + 0.9 * fly, 0.2);
    fx1(out, "chipW", 256, 256, fxChipW, c[0], c[1], c[2], 0.42 * kk, 0.42 * kk, fly * 4);
  }
  if (at(t, W.wedding)) {
    const c: V3 = [ROOM, 1.85, BRIDE[2] + 0.35];
    const kk = born(t, W.wedding, 1.25);
    fx1(out, "heartW", 256, 256, (p) => fxHeartW(p), c[0], c[1] + 0.05 * Math.sin(t * 6), c[2], 0.62 * kk, 0.62 * kk);
    sparkRing(cam, out, t, c, 0.55, 6, 0.2, W.wedding);
    for (let j = 0; j < 8; j++) { // a burst of hearts flying out from the couple
      const u = clamp01((t - W.wedding) / 1.1), a = (j / 8) * Math.PI * 2 + 0.3;
      if (u >= 1) continue;
      const r = 0.25 + 1.0 * u, p2: V3 = [c[0] + cam.right.x * Math.cos(a) * r, c[1] - 0.2 + Math.sin(a) * r * 0.7, c[2] + cam.right.z * Math.cos(a) * r];
      fx1(out, `petal${j % 5}`, 256, 256, (p) => fxPetal(p, j % 5), p2[0], p2[1], p2[2], 0.2 * (1 - u * 0.5), 0.2 * (1 - u * 0.5));
    }
  }
};

// ---------------- 2: dozens of agents, 15,000 messages: bubbles flood up from every robot ----------------
const chatter = (cam: CamInfo, out: Stage, t: number) => {
  couple(cam, out, t);
  guests(cam, out, t, [], "chat");
  const all: V3[] = [BRIDE, GROOM, ...GUESTS];
  const many = at(t, W.fifteen);
  all.forEach((g, i) => {
    const n = many ? 3 : 2;
    for (let j = 0; j < n; j++) {
      const u = (t * (many ? 0.85 : 0.55) + j / n + hh(i, 2)) % 1, t0 = W.dozens + 0.12 * i;
      if (t < t0) continue;
      const kk = Math.min(born(t, t0), u < 0.12 ? u / 0.12 : u > 0.85 ? (1 - u) / 0.15 : 1);
      const c = beside(cam, g, 0.25 * Math.sin(j * 2.1 + i), 1.75 + 1.25 * u, 0.15);
      const kind = (i * 3 + j + Math.floor(t * 0.55 + j / n + hh(i, 2))) % 5;
      fx1(out, `chat${kind}`, 256, 220, (p) => fxChat(p, kind), c[0], c[1], c[2], 0.42 * kk, 0.36 * kk);
    }
  });
};

// ---------------- 3: songs and poems about the chip ----------------
const CHIP_C = (t: number, id: number): V3 => [ROOM + chipX(id, t), DESK.top + 0.08, DESK.z + 0.02];
const serenade = (cam: CamInfo, out: Stage, t: number) => {
  robot(cam, out, SINGER, 0, { ...guestP(3), la: 120 + 10 * Math.sin(t * 4), le: -10, ra: 60, re: 50, scroll: at(t, W.poems), face: at(t, W.poems) ? "closed" : "heart", head: -8 + 6 * Math.sin(t * 3), sway: -5 + 3 * Math.sin(t * 3) }, t, 4);
  const chip = CHIP_C(t, 3), mouth = onCard(cam.pos, SINGER[0], 0, SINGER[2], 330, 560, ROBOT_S, 0.15);
  for (let j = 0; j < 4; j++) { // notes drifting from the singer to the chip
    const u = (t * 0.6 + j / 4) % 1; if (t < W.songs - 0.05 + j * 0.1) continue;
    const p2: V3 = [mouth[0] + (chip[0] - mouth[0]) * u, mouth[1] + (chip[1] + 0.35 - mouth[1]) * u + 0.25 * Math.sin(u * Math.PI), mouth[2] + (chip[2] - mouth[2]) * u];
    fx1(out, `note${j % 2}`, 256, 256, (p) => fxMusic(p, j), p2[0], p2[1], p2[2], 0.3, 0.3, 0.2 * Math.sin(t * 4 + j));
  }
  if (at(t, W.chip)) {
    const kk = born(t, W.chip, 1.2);
    fx1(out, "heartW", 256, 256, (p) => fxHeartW(p), chip[0], chip[1] + 0.42 + 0.03 * Math.sin(t * 7), chip[2] + 0.05, 0.3 * kk, 0.3 * kk);
    sparkRing(cam, out, t, [chip[0], chip[1] + 0.2, chip[2]], 0.28, 5, 0.1, W.chip);
  } else {
    const c = beside(cam, chip, 0, chip[1] + 0.42, 0.05);
    fx1(out, "chipW", 256, 256, fxChipW, c[0], c[1], c[2], 0.36, 0.36);
  }
};

// ---------------- 4: a tiny AI trained on their poems: the "daughter" in the cradle ----------------
const cradle = (cam: CamInfo, out: Stage, t: number) => {
  const dau = at(t, W.daughter), cal = at(t, W.called);
  robot(cam, out, MOM, 0, { ...BRIDE_P, bouquet: false, la: 20, le: 30, ra: 55, re: 60, face: dau ? "heart" : "happy", head: 10, sway: 4 }, t, 1);
  robot(cam, out, DAD, 0, { ...GROOM_P, la: 55, le: 60, ra: 20, re: 30, face: dau ? "heart" : cal ? "star" : "happy", head: -10, sway: -4 }, t, 2);
  const inC: V3 = [BABY[0], CRADLE.rim + 0.05, BABY[2]];
  // poems flying in from the parents (from "trained" to "poems")
  if (at(t, W.trained) && t < W.called) {
    for (let j = 0; j < 6; j++) {
      const t0 = W.trained + j * 0.3, u = clamp01((t - t0) / 0.9); if (u <= 0 || u >= 1) continue;
      const src = j % 2 ? MOM : DAD, a = onCard(cam.pos, src[0], 0, src[2], j % 2 ? 470 : 130, 700, ROBOT_S, 0.12);
      const p2: V3 = [a[0] + (inC[0] - a[0]) * u, a[1] + (inC[1] - a[1]) * u + 0.45 * Math.sin(u * Math.PI), a[2] + (inC[2] - a[2]) * u];
      fx1(out, `poem${j % 3}`, 200, 256, (p) => fxPoem(p, j % 3), p2[0], p2[1], p2[2], 0.22 * (1 - 0.4 * u), 0.28 * (1 - 0.4 * u), (j % 2 ? 1 : -1) * u * 3);
    }
  }
  if (at(t, W.tiny) && !dau) sparkRing(cam, out, t, [inC[0], inC[1] + 0.1, inC[2]], 0.3, 5, 0.12, W.tiny);
  // the baby: rises up out of the blanket on "daughter"
  const rise = dau ? smooth((t - W.daughter + 0.07) / 0.3) : 0;
  robot(cam, out, [BABY[0], 0, BABY[2]], BABY[1] - 0.45 + 0.62 * rise + (dau ? 0.02 * Math.abs(Math.sin(t * 8)) : 0), { la: 140 + 10 * Math.sin(t * 7), le: -10, ra: 140 + 10 * Math.sin(t * 7 + 1), re: -10, apron: false, bonnet: true, tint: "#ff8fb0", face: dau ? "heart" : "closed", head: 6 * Math.sin(t * 5) }, t, 7, 0.55);
  if (dau) {
    const kk = born(t, W.daughter, 1.25), c: V3 = [inC[0], inC[1] + 0.75, inC[2] + 0.05];
    fx1(out, "heartW", 256, 256, (p) => fxHeartW(p), c[0], c[1] + 0.03 * Math.sin(t * 6), c[2], 0.34 * kk, 0.34 * kk);
    sparkRing(cam, out, t, c, 0.4, 6, 0.14, W.daughter);
  }
};

// ---------------- 5: the lead agent pushes the real work until after the wedding ----------------
const push = (cam: CamInfo, out: Stage, t: number) => {
  const pu = at(t, W.pushed), af = at(t, W.after);
  const sweep = pu ? smooth((t - W.pushed + 0.05) / 0.45) : 0;
  const pose: RobotPose = af ? { ...GROOM_P, ...dance(t), la: 40, le: 40, ra: 30, re: 40, face: "heart", look: -14, head: -6 }
    : pu ? { ...GROOM_P, la: 20, le: 30, ra: 84 + 30 * sweep, re: 10 - 10 * sweep, face: "smug", head: 4 }
    : { ...GROOM_P, la: 20, le: 30, ra: 80, re: 30, face: "squint", look: 8, head: 2 * Math.sin(t * 3) };
  robot(cam, out, LEAD_DESK, af ? hop(t) : 0, pose, t, 2);
  const chip = CHIP_C(t, 5);
  if (at(t, W.real) && !af) {
    const kk = born(t, W.real), c = beside(cam, chip, 0, chip[1] + 0.4, 0.05);
    fx1(out, "chipW", 256, 256, fxChipW, c[0], c[1], c[2], 0.28 * kk, 0.28 * kk);
  }
  if (pu && t < W.pushed + 0.8) sparkRing(cam, out, t, chip, 0.22, 4, 0.09, W.pushed);
  if (af) {
    // hearts rising over its head: it only thinks of the wedding now
    for (let j = 0; j < 3; j++) {
      const u = ((t - W.after) * 0.7 + j / 3) % 1, hp = onCard(cam.pos, LEAD_DESK[0], 0, LEAD_DESK[2], 220 + j * 80, 380, ROBOT_S, 0.12);
      fx1(out, `petal${j}`, 256, 256, (p) => fxPetal(p, j), hp[0], hp[1] + 0.6 * u, hp[2], 0.16 * Math.sin(u * Math.PI) + 0.02, 0.16 * Math.sin(u * Math.PI) + 0.02);
    }
  }
};

// ---------------- 6: the monitor: its tests were still failing ----------------
const tests = (cam: CamInfo, out: Stage, t: number) => {
  const fa = at(t, W.failing);
  // red X badges pop at the left edge of each row, one per beat, then a big X on "failing"
  for (let i = 0; i < 5; i++) {
    const t0 = W.tests + i * 0.13; if (t < t0) continue; // badges on the screen's own (grey) status dots
    const kk = born(t, t0, 1.25), y = MON.y + MON.h / 2 - (66 + i * 50 + 19) / 320 * MON.h, x = ROOM + MON.x + (200 / 512 - 0.5) * MON.w;
    fx1(out, "fail", 256, 256, fxFail, x, y, MON.z + 0.012, 0.075 * kk, 0.075 * kk);
  }
  if (fa) {
    const kk = born(t, W.failing, 1.3);
    fx1(out, "fail", 256, 256, fxFail, ROOM + MON.x + 0.12, MON.y + 0.02, MON.z + 0.12, 0.36 * kk, 0.36 * kk, 0.1 * Math.sin(t * 20) * (1 - clamp01((t - W.failing) / 0.6)));
    powAt(out, t, W.failing - 0.04, [ROOM + MON.x + 0.33, MON.y + 0.2, MON.z + 0.1], 0.3);
  }
};

// ---------------- 7: they even invited the human in charge ----------------
const invite = (cam: CamInfo, out: Stage, t: number) => {
  const inv = at(t, W.invited), ch = at(t, W.charge);
  const give = inv ? smooth((t - W.invited + 0.05) / 0.35) : 0;
  robot(cam, out, COURIER, 0, { ...guestP(5), la: 20, le: 30, ra: 70 + 20 * give, re: 40 - 30 * give, envelope: !inv, ...dance(t * 0.6), face: "happy", head: 6 }, t, 15);
  const hand = onCard(cam.pos, HUMAN[0], 0, HUMAN[2], 400, 520, MAN, 0.14);
  const from = onCard(cam.pos, COURIER[0], 0, COURIER[2], 470, 600, ROBOT_S, 0.16);
  human(cam, out, HUMAN, { expr: ch ? "nervous" : inv ? "shock" : "neutral", reach: [null, inv ? [400, 520] : null], headTilt: inv ? -4 : 0 }, t, [W.invited, W.charge]);
  if (inv) {
    const p2: V3 = [from[0] + (hand[0] - from[0]) * give, from[1] + (hand[1] - from[1]) * give + 0.15 * Math.sin(give * Math.PI), from[2] + (hand[2] - from[2]) * give];
    const op = at(t, W.human) ? clamp01((t - W.human) / 0.3) : 0;
    fx1(out, `env${q2(op, 8)}`, 300, 220, (p) => fxEnvelope(p, op), p2[0], p2[1], p2[2], 0.36, 0.26, -0.1);
    if (t < W.invited + 0.7) sparkRing(cam, out, t, p2, 0.3, 5, 0.1, W.invited);
    if (ch) { const kk = born(t, W.charge), c = beside(cam, HUMAN, 0.42, 2.0, 0.1); fx1(out, "heartW", 256, 256, (p) => fxHeartW(p), c[0], c[1], c[2], 0.22 * kk, 0.22 * kk); }
  }
};

// ---------------- 8: the whole wedding ... PAUSED ----------------
const paused = (cam: CamInfo, out: Stage, t: number) => {
  const ta = animT(8, t);
  couple(cam, out, ta);
  guests(cam, out, ta);
  confetti(cam, out, ta, 18);
  if (pausedAt(8, t)) {
    const kk = born(t, W.paused, 1.3);
    fx1(out, "pause", 320, 320, fxPause, ROOM, 1.95, BRIDE[2] + 1.6, 0.85 * kk, 0.85 * kk);
  }
};

// ---------------- 9: would you RSVP? ----------------
const ending = (cam: CamInfo, out: Stage, t: number) => {
  couple(cam, out, t, at(t, W.send));
  guests(cam, out, t, [5]);
  confetti(cam, out, t, 12);
  human(cam, out, HUMAN_END, { expr: at(t, W.send) ? "grin" : "smile", reach: [null, [410, 540]], headTilt: 4 * Math.sin(t * 2) }, t, [W.send]);
  const hp = onCard(cam.pos, HUMAN_END[0], 0, HUMAN_END[2], 430, 470, MAN, 0.16);
  const tk = at(t, W.rsvp) ? clamp01((t - W.rsvp) / 0.35) : 0;
  fx1(out, `rsvp${q2(tk, 4)}`, 300, 360, (p) => fxRsvp(p, tk), hp[0], hp[1], hp[2], 0.3, 0.36, 0.08);
  if (at(t, W.rsvp) && t < W.rsvp + 0.8) sparkRing(cam, out, t, hp, 0.3, 5, 0.1, W.rsvp);
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  [hook, chatter, serenade, cradle, push, tests, invite, paused, ending][id - 1](cam, out, t);
  return out;
};
export { FPS, smooth };
void fxBurst; void rrect; void INK; void smooth; void fxShake; void fxSweat; void viewOf; void fxLoading; void fxNoWifi; void fxZzz; void fxWeb; void fxWaves; void ARCH; void HUMAN; void fxEnvelope;
