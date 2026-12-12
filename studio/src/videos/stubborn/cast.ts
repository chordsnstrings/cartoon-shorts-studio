// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, INK, rrect } from "./toon";
import { FPS, SHOTS, W, clamp01, smooth, at, V3, ROBOT, MAT, MATY, SP_MAT, BOT_MAT, TRACK, RING, knockAt, KNOCKS1, KNOCKS8, runX, GO, TAPE_T, FALL } from "./story";
import { fxSparkle, fxPow, fxWaves, fxShake } from "./robot";
import { fxBurst, fxRing } from "./toon";
import { fxQ, fxCheck, fxStar } from "./dfx";
import { fxDrop, fxPoof, fxBang } from "./gfx";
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

// ================= the stubborn short's cast =================
const who = (i: number, o: Outfit) => ({ i, o, okey: JSON.stringify(o) });
/** our streamer: an original toon (orange hoodie, red cap, white sneakers) — never drawn like the real person */
const SPO: Outfit = { jacket: "#f08a2c", pants: "#2b2f45", boots: "#f4f1ea", hat: "cap", cap: "#e8483c", skin: "#b07a52" };
const CREW: Outfit = { jacket: "#3a3f52", pants: "#2b2630", boots: "#2b2630", hat: "hair", hair: "#2a2020", skin: "#f0c8a0" };
const SPW = who(1, SPO);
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
/** the streamer, front view */
const spF = (cam: CamInfo, out: Stage, p: V3, fo: FrontOpts, t: number, swaps: number[] = []) => {
  out.places.push(person(cam, SPW, p[0], p[1], p[2], { side: false, mirror: false }, { mode: "stand", ...fo, blink: lidAt(t, 1, swaps) }, {}));
  blob(out, p[0], p[1], p[2], 1, 0.9);
};
/** the streamer, side view facing +x (or -x with mirror) */
const spS = (cam: CamInfo, out: Stage, p: V3, so: SideOpts, t: number, mirror = false) => {
  out.places.push(person(cam, SPW, p[0], p[1], p[2], { side: true, mirror }, {}, { mode: "stand", ...so, blink: lidAt(t, 1) }));
  blob(out, p[0], p[1], p[2], 1, 0.9);
};

// ---------------- the robots ----------------
const neoLid = (t: number, i = 9) => lidAt(t, i);
/** a robot card; roll (rad) spins it about the body centre (canvas y 560) lifted `lift` m above standing; ground y = pos[1] */
const neoP = (cam: CamInfo, out: Stage, P: NeoPose, t: number, pos: V3, roll = 0, lift = 0, mirror = false, s = ROBOT.s, shadow = true) => {
  const d = cam.pos.distanceTo(tmp.set(pos[0], pos[1] + 1.1, pos[2])) / s;
  const [w, h, k] = tier(d), light = light2D(cam, mirror);
  const pose: NeoPose = { blink: neoLid(t), ...P, light };
  const yaw = Math.atan2(cam.pos.x - pos[0], cam.pos.z - pos[2]), hc = (975 - 560) * SU * s;
  const xw: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const C: V3 = [pos[0], pos[1] + hc + lift, pos[2]];
  const fx = C[0] + hc * Math.sin(roll) * xw[0], fy = C[1] - hc * Math.cos(roll), fz = C[2] + hc * Math.sin(roll) * xw[2];
  out.places.push({ key: `N|${fkey(pose)}`, x: fx, y: fy, z: fz, scale: s, yaw, roll, mirror, size: [w, h, k], draw: (p) => drawNeo(p, pose) });
  if (shadow) blob(out, pos[0], pos[1], pos[2], 0.85 * s / (1 + 1.2 * lift), 0.85);
};
/** the stubborn robot at `feet`, facing screen-left (toward the streamer), tipped back toward screen-right by tilt 0..1
 *  about its heels; rise 0..1 bends the knees while it springs back up */
const bot = (cam: CamInfo, out: Stage, t: number, feet: V3, st: { tilt: number; rise: number }, face: NeoPose["face"], extra: Partial<NeoPose> = {}) => {
  const s = ROBOT.s, hc = (975 - 560) * SU * s, th = -st.tilt * Math.PI * 0.5 * 0.97;
  const yaw = Math.atan2(cam.pos.x - feet[0], cam.pos.z - feet[2]), xw: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const clear = 0.16 * st.tilt;
  const C: V3 = [feet[0] - hc * Math.sin(th) * xw[0], feet[1] + hc * Math.cos(th) + clear, feet[2] - hc * Math.sin(th) * xw[2]];
  let P: NeoPose;
  if (st.rise >= 0) { const r = st.rise, b = Math.sin(Math.PI * Math.min(1, r * 1.1));
    P = { side: true, la: 50 + 40 * b, le: 30, ra: 60 + 40 * b, re: 30, lean: 30 * (1 - r), drop: 120 * b, fl: [300, 960], fr: [320, 960], face: "focus", ...extra };
  } else if (st.tilt > 0.02) {
    P = { side: true, la: 150 + 20 * st.tilt, le: 20, ra: 165 + 10 * st.tilt, re: 15, fl: [296, 960], fr: [318, 960], face: st.tilt > 0.95 ? "dots" : "wide", ...extra };
  } else P = { side: true, la: -6, le: 14, ra: 8, re: 18, fl: [292, 962], fr: [318, 962], face, ...extra };
  const yawBlob = feet; void yawBlob;
  neoP(cam, out, P, t, [C[0], C[1] - hc, C[2]], th, 0, true, s, false);
  blob(out, (feet[0] + C[0]) / 2, feet[1], (feet[2] + C[2]) / 2, 0.85 + 0.5 * st.tilt, 0.85);
};
/** cream dust puffs where the robot's back lands */
const landFx = (cam: CamInfo, out: Stage, t: number, land: number, feet: V3) => {
  const d = t - land;
  if (d > -0.03 && d < 0.45) { const k = clamp01(d / 0.4), c = off(cam, feet, 0.95, 0);
    for (const s of [-1, 1]) { const q = off(cam, c, s * (0.45 + 0.35 * k), 0); fx1(out, `pf${Math.floor(k * 24)}`, 300, 300, (p) => fxPoof(p, k), q[0], feet[1] + 0.12 + 0.12 * k, q[2], 0.28 + 0.22 * k, 0.28 + 0.22 * k, 0, true); } }
};

// ---------------- the crowd behind the barriers ----------------
const crowd = (cam: CamInfo, out: Stage, t: number, hype = 1) => {
  for (let r = 0; r < 2; r++) for (let i = 0; i < 26; i++) {
    const x = -36 + i * 2.85 + (r ? 1.4 : 0), z = TRACK.z - 3.7 - r * 0.9;
    const up = Math.round((0.5 + 0.5 * Math.sin(t * 7 * hype + i * 1.7 + r)) * 3) / 3;
    const v = i * 2 + r;
    fx1(out, `crowd${v}|${up}`, 512, 256, (p) => fxCrowdF(p, v, up), x, 1.85 + r * 0.2, z, 4.6, 2.3);
  }
};

// ---------------- 1: hook — knocked down, pops back up, again ----------------
const knockScene = (cam: CamInfo, out: Stage, t: number, list: typeof KNOCKS1, celebrate: (t: number, st: ReturnType<typeof knockAt>) => FrontOpts | null, botFace: NeoPose["face"]) => {
  const st = knockAt(t, list);
  const fo = celebrate(t, st);
  if (fo && st.push < 0.05) spF(cam, out, SP_MAT, fo, t);
  else spS(cam, out, SP_MAT, { mode: "push", pose: st.push, expr: st.push > 0.3 ? "grin" : "stern" }, t);
  bot(cam, out, t, BOT_MAT, st, botFace);
  landFx(cam, out, t, st.land, BOT_MAT);
  // back up: little sparkles over its head
  for (const k of list) { const d = t - (k.rise + 0.75); if (d > 0 && d < 0.8) sparkles(out, [BOT_MAT[0], 2.05, BOT_MAT[2]], t, 0.18, 0.3); }
  crowd(cam, out, t, 1.2);
};
const hook = (cam: CamInfo, out: Stage, t: number) => knockScene(cam, out, t, KNOCKS1, (tt, st) => {
  if (tt < 0.32) return null;
  if (st.rise >= 0 || (tt > 2.0 && tt < 3.0)) return { expr: "shock", reach: [[175, 300], [425, 300]] };
  if (tt > 3.0 && tt < 3.55) return null;
  if (tt >= 3.55) return { expr: "shock", reach: [[205, 230], [395, 230]] };
  return { expr: "laugh", reach: [[170, 220], [430, 220]] };
}, "happy");

// ---------------- 2: the plaza, live to millions ----------------
const arena = (cam: CamInfo, out: Stage, t: number) => {
  const t0 = 148 / FPS, z = 2.2 + 0.95 * (t - t0), x = 0.15;
  out.places.push(person(cam, SPW, x, 0, z, { side: false, mirror: false }, { mode: "stroll", phase: z / 1.5, expr: at(t, W.millions) ? "laugh" : "grin", prop: "phone", reach: [[150, 300 + 30 * Math.sin(t * 9)], [450, 200]], blink: lidAt(t, 1) }, {}));
  blob(out, x, 0, z, 1, 0.9);
  const lv = onCard(cam, [x, 0, z], 520, 120, 1, 0.1); fx1(out, `live${Math.floor((t * 3) % 3)}`, 256, 256, (p) => fxLive(p, (t * 3) % 1), lv[0], lv[1], lv[2], 0.4, 0.4);
  // hearts and eyes float up over the crowd (more after "millions")
  const n = at(t, W.millions) ? 14 : at(t, W.live) ? 8 : 4;
  for (let i = 0; i < n; i++) {
    const u = ((t - t0) * 0.45 + hh(i, 3)) % 1, px = -7 + 14 * hh(i, 5), py = 2.2 + 6 * u, pz = -4.5 + 2 * hh(i, 7), s = (0.8 + 0.4 * hh(i, 2)) * Math.sin(Math.PI * Math.min(1, u * 1.4));
    if (i % 3 === 2) fx1(out, "eye", 256, 256, fxEye, px, py, pz, 0.9 * s, 0.9 * s);
    else fx1(out, `heart${i % 2}`, 256, 256, (p) => fxHeart(p, i % 2 ? "#ff4f7a" : "#ff8fb0"), px, py, pz, 0.8 * s, 0.8 * s, 0.2 * Math.sin(t * 3 + i));
  }
  crowd(cam, out, t, 1.3);
};

// ---------------- 3: the sprint ----------------
const runSP = (cam: CamInfo, out: Stage, t: number, x: number, expr: Expr) => {
  const z = TRACK.lanes[1], going = t > GO;
  if (!going) { spS(cam, out, [x, 0, z], { mode: "stand", expr: "stern" }, t); return; }
  const pl = person(cam, SPW, x, 0, z, { side: true, mirror: false }, {}, { mode: "march", phase: (x - TRACK.start) / 2.6, stride: 1.6, stomp: 1.8, expr, blink: lidAt(t, 1) }); pl.roll = -0.2; out.places.push(pl);
  blob(out, x, 0, z, 1, 0.9);
};
const runBot = (cam: CamInfo, out: Stage, t: number, x: number, face: NeoPose["face"], acc = "#f08a2c") => {
  const z = TRACK.lanes[0];
  if (t <= GO) { neoP(cam, out, { side: true, la: -20, le: 40, ra: 25, re: 50, lean: 10, drop: 30, fl: [270, 960], fr: [340, 960], face: "focus", acc }, t, [x, 0, z]); return; }
  const ph = ((x - TRACK.start) / 2.2) * Math.PI * 2, s = Math.sin(ph), c = Math.cos(ph);
  neoP(cam, out, { side: true, la: -50 * s, le: 80, ra: 50 * s, re: 80, hl: 38 * s, kl: 25 + 45 * Math.max(0, -s), hr: -38 * s, kr: 25 + 45 * Math.max(0, s), lean: 12, face, acc }, t, [x, 0, z], 0, 0.04 * Math.abs(c));
};
const sprint = (cam: CamInfo, out: Stage, t: number) => {
  const xs = runX("sp", t), xb = runX("bot", t);
  runBot(cam, out, t, xb, "focus");
  runSP(cam, out, t, xs, t > GO + 1.6 ? "grin" : "stern");
  const db = t - (W.fastest - 0.08);
  if (db > 0 && t < W.runner + 0.6 && false) { const s = pop(db); fx1(out, "bolt", 200, 300, fxBolt, xb + 0.05, 2.25 + 0.04 * Math.sin(db * 8), TRACK.lanes[0], 0.3 * s, 0.45 * s, 0.15); }
  crowd(cam, out, t, 1.6);
};

// ---------------- 4: he won! ----------------
const afterX = (who: "sp" | "bot", t: number) => {
  const T = who === "sp" ? TAPE_T : GO + 3.75, v = who === "sp" ? 9.3 : 6.7, stop = who === "sp" ? 2.3 : 1.25;
  if (t < T) return runX(who, t);
  return TRACK.fin + stop * (1 - Math.exp(-(t - T) * v / stop));
};
const won = (cam: CamInfo, out: Stage, t: number) => {
  const xs = afterX("sp", t), xb = afterX("bot", t), turn = W.won - 0.12;
  if (t < turn) runSP(cam, out, t, xs, "laugh");
  else { const p: V3 = [xs, 0, TRACK.lanes[1]]; spF(cam, out, p, { expr: "laugh", reach: [[170, 215 + 10 * Math.sin(t * 10)], [430, 215 - 10 * Math.sin(t * 10)]] }, t, [turn]);
    const dm = t - (W.won - 0.02); if (dm > 0) { const s = pop(dm), q = onCard(cam, p, 300, 470, 1, 0.12); fx1(out, "medal", 200, 300, fxMedal, q[0], q[1] - 0.12 * (1 - s), q[2], 0.22 * s, 0.33 * s); }
    sparkles(out, [xs, 2.35, TRACK.lanes[1]], t, 0.2, 0.4);
  }
  if (t < GO + 3.75 + 0.5) runBot(cam, out, t, xb, "focus"); else neoP(cam, out, { side: true, la: 6, le: 10, ra: 8, re: 14, fl: [292, 962], fr: [318, 962], face: "happy" }, t, [xb, 0, TRACK.lanes[0]]);
  crowd(cam, out, t, 1.8);
};
// ---------------- 5: the track was short ----------------
const short = (cam: CamInfo, out: Stage, t: number) => {
  const xs = afterX("sp", t), xb = afterX("bot", t), p: V3 = [xs, 0, TRACK.lanes[1]];
  spF(cam, out, p, { expr: "laugh", reach: [[170, 215], [430, 215]] }, t);
  neoP(cam, out, { side: true, la: 6, le: 10, ra: 8, re: 14, fl: [292, 962], fr: [318, 962], face: "happy" }, t, [xb, 0, TRACK.lanes[0]]);
  const d = t - (W.short - 0.1);
  if (d > 0) { const s = pop(d), q = off(cam, [12.3, 2.25, 0.65], 0.5, 0.03 * Math.sin(d * 5)); fx1(out, `tape${Math.floor(clamp01(d / 0.5) * 6)}`, 320, 200, (pp) => fxTape(pp, clamp01(d / 0.5)), q[0], q[1], q[2], 0.95 * s, 0.6 * s, -0.08);
    const q2 = off(cam, [12.3, 2.3, 0.65], 0.05, 0.62); fx1(out, "q", 200, 300, fxQ, q2[0], q2[1], q2[2], 0.3 * s, 0.45 * s, 0.1); }
  crowd(cam, out, t, 1.5);
};
// ---------------- 6: and the robot was polite ----------------
const polite = (cam: CamInfo, out: Stage, t: number) => {
  const sp: V3 = [10.95, 0, 0.45], bp: V3 = [12.45, 0, -0.3];
  spF(cam, out, sp, { expr: at(t, W.polite) ? "smile" : "laugh", reach: at(t, W.polite) ? [null, [400, 470]] : [[170, 215], [430, 215]], look: at(t, W.polite) ? 0.5 : 0 }, t, [W.polite]);
  const q = onCard(cam, sp, 300, 470, 1, 0.12); fx1(out, "medal", 200, 300, fxMedal, q[0], q[1], q[2], 0.22, 0.33);
  const b = smooth((t - (W.polite - 0.12)) / 0.35) * (t < W.polite + 0.9 ? 1 : 1 - smooth((t - W.polite - 0.9) / 0.3));
  neoP(cam, out, { side: true, la: -8 - 4 * b, le: 10, ra: 8 - 6 * b, re: 14, lean: 55 * b, head: 10 * b, fl: [292, 962], fr: [318, 962], face: b > 0.3 ? "closed" : "happy" }, t, bp, 0, 0, true);
  if (b > 0.5) sparkles(out, [bp[0], 2.0, bp[2]], t, 0.16, 0.3);
  crowd(cam, out, t, 1.2);
};

// ---------------- 7: robot boxing — the robot copies his every move ----------------
type Move = "idle" | "guard" | "jabL" | "jabR" | "up";
const moveAt = (t: number): Move => t < W.boxing - 0.1 ? "idle" : t < W.copying ? "guard" : t < W.copying + 0.33 ? "jabR" : t < W.his ? "guard" : t < W.every + 0.2 ? "jabL" : t < W.move - 0.05 ? "guard" : "up";
const SP_REACH: Record<Move, [P2 | null, P2 | null]> = {
  idle: [null, null], guard: [[205, 505], [395, 505]], jabR: [[205, 505], [590, 470]], jabL: [[10, 470], [395, 505]], up: [[175, 200], [425, 200]],
};
type P2 = [number, number];
const BOT_ARMS: Record<Move, { la: number; le: number; ra: number; re: number }> = {
  idle: { la: 4, le: 6, ra: 4, re: 6 }, guard: { la: 28, le: -168, ra: 28, re: -168 }, jabR: { la: 28, le: -168, ra: 88, re: 4 }, jabL: { la: 88, le: 4, ra: 28, re: -168 }, up: { la: 160, le: 8, ra: 160, re: 8 },
};
const boxing = (cam: CamInfo, out: Stage, t: number) => {
  const m = moveAt(t), mb = moveAt(t - 0.1);
  const sp: V3 = [-24.85, 0, 2.3], rb: V3 = [-23.6, RING.deck, RING.p[2] + 1.65];
  spF(cam, out, sp, { expr: m === "up" ? "laugh" : m === "idle" ? "grin" : "stern", reach: SP_REACH[m] }, t);
  neoP(cam, out, { ...BOT_ARMS[mb], fl: [272, 962], fr: [328, 962], face: mb === "up" ? "star" : mb === "idle" ? "happy" : "focus", col: "#e9564c", acc: "#f2c43a" }, t, rb, 0, 0, false, 1.15);
  if (m !== mb || (at(t, W.copying) && t < W.move + 0.4)) {
    const q = off(cam, [rb[0], rb[1] + 2.0, rb[2]], 0.15, 0); fx1(out, "waves", 256, 256, (p) => fxWaves(p, (t * 2) % 1), q[0], q[1], q[2], 0.4, 0.4, -0.5);
  }
  if (m === "up") sparkles(out, [rb[0], rb[1] + 1.95, rb[2]], t, 0.16, 0.3);
  crowd(cam, out, t, 1.4);
};

// ---------------- 8: last test — down it went, back up in seconds, every time ----------------
const test = (cam: CamInfo, out: Stage, t: number) => knockScene(cam, out, t, KNOCKS8, (tt, st) => {
  if (tt < W.knock - 0.1) return { expr: "grin", reach: [[250, 520], [350, 520]] };
  if (tt < KNOCKS8[0].push - 0.3) return null;
  if (st.push > 0.05) return null;
  if (tt < KNOCKS8[0].rise) return { expr: "laugh", reach: [[170, 220], [430, 220]] };
  if (tt > KNOCKS8[1].rise + 0.4) return { expr: "shock", reach: [[205, 230], [395, 230]] };
  return { expr: "shock", reach: [[175, 300], [425, 300]] };
}, "happy");

// ---------------- 9: he gives up ----------------
const gaveUp = (cam: CamInfo, out: Stage, t: number) => {
  const sp: V3 = [MAT.p[0] - 0.3, MATY, MAT.p[2] + 0.6], bp: V3 = [MAT.p[0] + 0.95, MATY, MAT.p[2] - 0.35];
  const thrown = W.gave - 0.05, tossing = t > thrown;
  out.places.push(person(cam, SPW, sp[0], sp[1], sp[2], { side: false, mirror: false }, { mode: "sit", expr: tossing ? "relief_open" : "dazed", reach: tossing ? [null, [520, 430]] : [[185, 880], [415, 880]], blink: lidAt(t, 1, [thrown]) }, {}));
  blob(out, sp[0], sp[1], sp[2], 1.1, 0.9);
  const q = onCard(cam, sp, 300, 790, 1, 0.12); fx1(out, "medal", 200, 300, fxMedal, q[0], q[1], q[2], 0.2, 0.3);
  if (at(t, W.fastest2) && t < W.and3) sparkles(out, [q[0], q[1] + 0.15, q[2]], t, 0.12, 0.15);
  for (let i = 0; i < 2; i++) { const u = (t * 0.9 + i * 0.5) % 1, d = onCard(cam, sp, i ? 400 : 200, 520 - 60 * u, 1, 0.14); if (!tossing || t > thrown + 1.2) fx1(out, "sweat", 128, 160, fxSweat, d[0], d[1], d[2], 0.1, 0.125); }
  if (tossing) { // the towel arcs up and lands on the mat between them
    const k = clamp01((t - thrown) / 0.9), a = onCard(cam, sp, 520, 430, 1, 0.1), b2: V3 = [MAT.p[0] + 0.05, MATY + 0.08, MAT.p[2] + 0.25];
    const x = a[0] + (b2[0] - a[0]) * k, z = a[2] + (b2[2] - a[2]) * k, y = a[1] + (b2[1] - a[1]) * k + 1.1 * Math.sin(Math.PI * k);
    if (k < 1) fx1(out, `towel${Math.floor(t * 8) % 4}`, 256, 256, (p) => fxTowel(p, (Math.floor(t * 8) % 4) / 4), x, y, z, 0.85, 0.85, k * 2.2);
    else out.fx.push({ key: "towel0", cw: 256, ch: 256, draw: (p) => fxTowel(p, 0), x: b2[0], y: MATY + 0.015, z: b2[2], w: 0.8, h: 0.8, flat: true, rot: 0.4 });
  }
  const wave = t > W.gave + 0.55;
  neoP(cam, out, wave ? { la: 6, le: 8, ra: 155, re: 35 * Math.sin(t * 12), fl: [276, 962], fr: [324, 962], face: "smug" } : { la: 6, le: 8, ra: 6, re: 8, fl: [276, 962], fr: [324, 962], face: "happy" }, t, bp);
  crowd(cam, out, t, 1.0);
};
// ---------------- 10: ending — the robot beckons ----------------
const ending = (cam: CamInfo, out: Stage, t: number) => {
  const bp: V3 = [MAT.p[0] + 0.55, MATY, MAT.p[2] - 0.2];
  const curl = 0.5 + 0.5 * Math.sin(t * 9);
  neoP(cam, out, { la: 70, le: -95 - 35 * (1 - curl), ra: 70, re: -95 - 35 * curl, fl: [262, 962], fr: [338, 962], face: at(t, W.send) ? "star" : "smug" }, t, bp);
  if (at(t, W.send)) sparkles(out, [bp[0], 2.0, bp[2]], t, 0.17, 0.35);
  crowd(cam, out, t, 1.6);
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  [hook, arena, sprint, won, short, polite, boxing, test, gaveUp, ending][id - 1](cam, out, t);
  return out;
};
export { FPS };
void INK; void rrect; void bodySide; void fxBurst; void fxRing; void fxCheck; void fxDrop; void fxStar; void fxBang; void fxPow; void fxShake; void bodyFront;
void FALL; void KNOCKS1; void smooth;
