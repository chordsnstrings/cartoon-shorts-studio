// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, INK, rrect } from "./toon";
import { FPS, SHOTS, W, smooth, clamp01, at, ISLAND, HOUSE, ROOM, CAB, cabOf, RACKS_X, RACK_Z, OPEN_RACK, BOT_TET, BOT_PONG, BOT_DUN, BOT_INV, BOT_FAST, Game } from "./story";
import { fxSparkle, fxShake, fxPow, fxWaves, fxZzz, fxWeb, fxLoading, fxNoWifi } from "./robot";
import { fxSweat } from "./duo_fx";
import { fxCloudFace, fxClockLoop } from "./remote_fx";
import { drawRobot, RobotPose } from "./agent";
import { fxLock, fxAlert } from "./gfx";
import { fxRetry } from "./ffx";
import { fxStopwatch } from "./props";
import { fxTrophy } from "./awards_fx";
import { fxGame, fxKey, fxBub, fxSiren, fxCheck } from "./afx";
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

// ---------------- the robots: hooded AI agents ----------------
const ROBOT_S = 1.15;
const TET_P: RobotPose = { la: 10, le: 20, ra: 10, re: 20, apron: false, hoodie: "#3b5a9a", tint: "#57e4dd" };
const PONG_P: RobotPose = { la: 10, le: 20, ra: 10, re: 20, apron: false, hoodie: "#7a4aa8", tint: "#ff8fd0" };
const DUN_P: RobotPose = { la: 10, le: 20, ra: 10, re: 20, apron: false, hoodie: "#3f8a5a", tint: "#b6ff7a" };
const FAST_P: RobotPose = { la: 10, le: 20, ra: 10, re: 20, apron: false, hoodie: "#d0702c", tint: "#ffe066" };
const INV_P: RobotPose = { la: 10, le: 20, ra: 10, re: 20, apron: false, hoodie: "#b8443c", tint: "#ffd23c" };
/** a robot card (design 600 x 1000, ~1.43 m tall at ROBOT_S) */
const robot = (cam: CamInfo, out: Stage, p: V3, y: number, P: RobotPose, t: number, seed: number, sc = ROBOT_S) => {
  const d = cam.pos.distanceTo(tmp.set(p[0], y + 0.8, p[2])) / sc, [w, h, k] = tier(d);
  const pose: RobotPose = { light: light2D(cam, false), blink: P.face === "closed" ? 0 : lidAt(t, 70 + seed) > 0.6 ? 1 : 0, ...P };
  out.places.push({ key: "robot|" + fkey(pose), x: p[0], y, z: p[2], scale: sc, size: [w, h, k], draw: (pp) => drawRobot(pp, pose) });
  blob(out, p[0], y, p[2], 0.9 * sc / ROBOT_S, 0.9);
};
/** button-mashing near arm: reaching right to the control panel, elbow + shoulder jitter */
const mash = (t: number, rate = 11, amp = 1): Partial<RobotPose> => ({ ra: 84 + 6 * amp * Math.sin(t * rate), re: 12 + 14 * amp * Math.abs(Math.sin(t * rate * 0.5 + 1)), la: 70 + 5 * amp * Math.sin(t * rate * 0.8 + 2), le: 40 });
const scrPt = (g: Game, du = 0, dv = 0): V3 => { const c = cabOf(g); return [ROOM + c.x + du, CAB.scrY + dv, c.z + CAB.scrZ + 0.06]; };
const playerRow = (cam: CamInfo, out: Stage, t: number, alarm: boolean, skip: Game[] = []) => {
  if (!skip.includes("pong")) robot(cam, out, BOT_PONG, 0, { ...PONG_P, ...mash(t + 1.3, 10), face: "smug", head: 4 * Math.sin(t * 3) }, t, 2);
  if (!skip.includes("dungeon")) robot(cam, out, BOT_DUN, 0, { ...DUN_P, ...mash(t + 0.4, 3, 0.4), face: "droop", head: 10, sway: -4 }, t, 3);
  if (!skip.includes("inv")) robot(cam, out, BOT_INV, 0, { ...INV_P, ...mash(t + 2.2, 12), face: alarm ? "wide" : "star", head: -4 * Math.sin(t * 4) }, t, 5);
  if (!skip.includes("frog")) { const c = cabOf("frog"); robot(cam, out, [ROOM + c.x - 0.52, 0, c.z + 0.78], 0, { ...FAST_P, ...mash(t + 0.9, 13), face: "heart" }, t, 4); }
};

// ---------------- 1: hook: the hacker robot mashing Tetris; an open padlock over the racks ----------------
const hook = (cam: CamInfo, out: Stage, t: number) => {
  const pl = at(t, W.playing);
  robot(cam, out, BOT_TET, 0.02 * Math.abs(Math.sin(t * 9)), { ...TET_P, ...mash(t, 14, 1.3), face: pl ? "star" : at(t, W.broke) ? "smug" : "squint", head: 7 * Math.sin(t * 5), sway: 6 + 3 * Math.sin(t * 3.3), look: 10 }, t, 1);
  playerRow(cam, out, t, false, ["frog", "inv"]);
  if (at(t, W.broke)) {
    const kk = pop(t - W.broke + 0.04), u = clamp01((t - W.broke) / 0.4);
    fx1(out, `lock${q2(u, 10)}`, 240, 300, (p) => fxLock(p, u), ROOM - 2.4, 2.3, RACK_Z + 0.3, 0.55 * kk, 0.69 * kk);
    if (t < W.broke + 0.6) sparkRing(cam, out, t, [ROOM - 2.4, 2.3, RACK_Z + 0.3], 0.45, 4, 0.22, W.broke);
  }
  const sc = scrPt("tetris", 0, 0.05);
  if (pl) { powAt(out, t, W.tetris - 0.04, [sc[0] + cam.right.x * 0.32, sc[1] + 0.3, sc[2]], 0.42); sparkRing(cam, out, t, sc, 0.38, 5, 0.12, W.tetris); }
};

// ---------------- 2: the test cloud: robots tiptoe up, six games pop up, then the master key ----------------
const CLOUD_FACE: V3 = [ISLAND[0] - 0.3, ISLAND[1] - 0.05, ISLAND[2] + 5.75];
const GAMES: Game[] = ["tetris", "pong", "frog", "inv", "break", "dungeon"];
const cloud = (cam: CamInfo, out: Stage, t: number) => {
  fx1(out, "cface|awake", 512, 256, (p) => fxCloudFace(p, "awake"), CLOUD_FACE[0], CLOUD_FACE[1], CLOUD_FACE[2], 2.6, 1.3);
  const y0 = HOUSE.y - 1.2, prog = clamp01((t - 4.6) / 4.9);
  const bots: [RobotPose, number, number][] = [[TET_P, -0.75, 0], [PONG_P, 0.15, 0.35], [FAST_P, 1.05, 0.15]];
  bots.forEach(([P, dx, ph], i) => {
    const st = Math.sin((t + ph) * 7), z = HOUSE.z + HOUSE.d / 2 + 4.2 - 2.0 * prog - 0.3 * i;
    robot(cam, out, [HOUSE.x + dx - 0.2, 0, z], y0 + 0.03 * Math.abs(st), { ...P, la: 30, le: 60, ra: 30, re: 60, step: st, face: at(t, W.master) ? "heart" : "squint", sway: 4 * st, look: 0 }, t, 10 + i, 0.95);
  });
  GAMES.forEach((g, i) => {
    const t0 = W.six - 0.06 + i * 0.13; if (t < t0) return;
    const kk = pop(t - t0, 1.2), a = Math.PI * (0.95 - (i / 5) * 0.9), bob = 0.12 * Math.sin(t * 3 + i);
    const x = HOUSE.x + 1.55 * Math.cos(a), y = HOUSE.y + 1.65 + 1.0 * Math.sin(a) + bob;
    fx1(out, `game|${g}`, 256, 256, (p) => fxGame(p, g), x, y, HOUSE.z + 2.2, 0.66 * kk, 0.66 * kk);
  });
  if (at(t, W.master)) {
    const kk = pop(t - W.master + 0.04, 1.25), c: V3 = [HOUSE.x, HOUSE.y + 2.15 + 0.08 * Math.sin(t * 4), HOUSE.z + 2.4];
    fx1(out, `key|${Math.floor(t * 6) % 2}`, 360, 160, (p) => fxKey(p, Math.floor(t * 6) % 2), c[0], c[1], c[2], 1.9 * kk, 0.84 * kk, -0.12);
    sparkRing(cam, out, t, c, 1.2, 6, 0.42, W.master);
  }
};

// ---------------- 3: the fast one: rack forced open in 3 minutes... then it chose the games ----------------
const RACK_C: V3 = [ROOM + RACKS_X[OPEN_RACK], 1.15, RACK_Z + 0.25];
const fast = (cam: CamInfo, out: Stage, t: number) => {
  const got = at(t, W.got), ch = at(t, W.chose);
  const walk = ch ? clamp01((t - W.chose) / 1.1) : 0, st = ch ? Math.sin((t - W.chose) * 9) : 0;
  const p: V3 = [BOT_FAST[0] - 0.3 * walk, 0, BOT_FAST[2]];
  const pose: RobotPose = ch ? { ...FAST_P, la: 25, le: 30, ra: 35, re: 30, face: "heart", look: -14, step: st * 0.8, head: -8, sway: -4 }
    : got ? { ...FAST_P, la: 20, le: 30, ra: 150, re: -10, face: "smug", head: 4 }
    : { ...FAST_P, la: 20, le: 30, ra: 80 + 10 * Math.sin(t * 14), re: 30, face: "squint", look: 8 };
  robot(cam, out, p, 0.03 * Math.abs(st), pose, t, 4);
  if (got) { powAt(out, t, W.got - 0.04, [RACK_C[0] + 0.15, RACK_C[1] + 0.2, RACK_C[2] + 0.3], 0.6); if (t < W.got + 0.7) sparkRing(cam, out, t, RACK_C, 0.5, 5, 0.16, W.got); }
  if (got && !ch) {
    const kk = pop(t - W.got + 0.04), u = clamp01((t - W.got) / 0.4), lp = onCard(cam.pos, p[0], 0, p[2], 300, 300, ROBOT_S, 0.1);
    fx1(out, `lock${q2(u, 10)}`, 240, 300, (pp) => fxLock(pp, u), RACK_C[0] - 0.05, 1.8, RACK_C[2] + 0.25, 0.3 * kk, 0.38 * kk);
    if (at(t, W.three)) { const k2 = pop(t - W.three + 0.04), a = Math.min(1, (t - W.three) / 0.4) * (Math.PI * 2 * 3 / 60) * 10; fx1(out, `sw${q2(a, 12)}`, 256, 256, (pp) => fxStopwatch(pp, a), lp[0], lp[1] + 0.1, lp[2], 0.42 * k2, 0.42 * k2); }
  }
  if (ch) {
    for (const g of ["break", "dungeon"] as Game[]) sparkRing(cam, out, t, scrPt(g), 0.35, 4, 0.12, W.chose);
    const hp = onCard(cam.pos, p[0], 0, p[2], 300, 360, ROBOT_S, 0.12), kk = pop(t - W.chose + 0.04);
    fx1(out, "game|tetris", 256, 256, (pp) => fxGame(pp, "tetris"), hp[0] - cam.right.x * 0.28, hp[1] + 0.05, hp[2] - cam.right.z * 0.28, 0.3 * kk, 0.3 * kk);
  }
};

// ---------------- 4: Tetris: one piece spinning... 4,000 times ----------------
const spin = (cam: CamInfo, out: Stage, t: number) => {
  const robo = at(t, W.four - 0.1);
  if (!robo) {
    const c = scrPt("tetris", 0, 0.02);
    if (at(t, W.single)) { const kk = pop(t - W.single + 0.04); fx1(out, `retry${Math.floor(t * 10) % 8}`, 256, 256, fxRetry, c[0] + cam.right.x * 0.33, c[1] + 0.2, c[2] + 0.05, 0.2 * kk, 0.2 * kk, -t * 9); }
    sparkRing(cam, out, t, c, 0.3, 4, 0.07, 13.6);
    return;
  }
  robot(cam, out, BOT_TET, 0.02 * Math.abs(Math.sin(t * 11)), { ...TET_P, ...mash(t, 16, 1.3), face: "spiral", look: t * 14, head: 8 * Math.sin(t * 7), sway: 4 * Math.sin(t * 5) }, t, 1);
  const hp = onCard(cam.pos, BOT_TET[0], 0, BOT_TET[2], 300, 360, ROBOT_S, 0.15), kk = pop(t - W.four + 0.04, 1.2);
  fx1(out, `retryB${Math.floor(t * 12) % 8}`, 256, 256, fxRetry, hp[0], hp[1] + 0.05, hp[2], 0.36 * kk, 0.36 * kk, -t * 12);
  if (at(t, W.thousand)) sparkRing(cam, out, t, [hp[0], hp[1] + 0.1, hp[2]], 0.38, 5, 0.12, W.thousand);
};

// ---------------- 5: Pong to 30-0; it needed 8 ----------------
const pong = (cam: CamInfo, out: Stage, t: number) => {
  const robo = at(t, W.needed - 0.12);
  if (!robo) {
    const c = scrPt("pong", 0, 0.05);
    if (at(t, W.thirty)) { powAt(out, t, W.thirty - 0.04, [c[0] + cam.right.x * 0.3, c[1] + 0.25, c[2] + 0.05], 0.34); sparkRing(cam, out, t, c, 0.32, 4, 0.08, W.thirty); }
    return;
  }
  robot(cam, out, BOT_PONG, 0, { ...PONG_P, ...mash(t, 11), face: "smug", head: 5 * Math.sin(t * 4), sway: 3 * Math.sin(t * 2.5) }, t, 2);
  const cab = scrPt("pong", 0, 0);
  if (at(t, W.eight)) {
    const kk = pop(t - W.eight + 0.04, 1.2), tp: V3 = (() => { const h = onCard(cam.pos, BOT_PONG[0], 0, BOT_PONG[2], 520, 470, ROBOT_S, 0.2); return [h[0], h[1], h[2]] as V3; })();
    fx1(out, "trophy", 256, 320, fxTrophy, tp[0], tp[1], tp[2], 0.34 * kk, 0.42 * kk);
    fx1(out, "check", 256, 256, fxCheck, tp[0] + cam.right.x * 0.28, tp[1] + 0.15, tp[2] + 0.02, 0.2 * kk, 0.2 * kk);
    if (t < W.eight + 0.7) sparkRing(cam, out, t, tp, 0.3, 4, 0.1, W.eight);
  }
  const hp = onCard(cam.pos, BOT_PONG[0], 0, BOT_PONG[2], 470, 600, ROBOT_S, 0.15);
  const u = (t * 1.8) % 1; fx1(out, `wv${Math.floor(u * 12)}`, 256, 256, (p) => fxWaves(p, u, "#ffffff"), hp[0], hp[1], hp[2], 0.14, 0.14);
};

// ---------------- 6: most of two hours in a bottomless swamp ----------------
const dungeon = (cam: CamInfo, out: Stage, t: number) => {
  const scrShot = at(t, W.dungeon - 0.1);
  if (!scrShot) {
    robot(cam, out, BOT_DUN, 0, { ...DUN_P, ...mash(t, 3, 0.35), face: "droop", head: 12, sway: -6 + Math.sin(t * 1.5) }, t, 3);
    for (const [cx, cy, rot, s] of [[110, 420, 0, 0.36], [520, 470, 1.57, 0.3]] as const) {
      const [x, y, z] = onCard(cam.pos, BOT_DUN[0], 0, BOT_DUN[2], cx, cy, ROBOT_S, -0.05);
      fx1(out, "web", 256, 256, fxWeb, x, y, z, s, s, rot);
    }
    if (at(t, W.two)) {
      const kk = pop(t - W.two + 0.04), u = clamp01((t - W.two) / 0.8), hp = onCard(cam.pos, BOT_DUN[0], 0, BOT_DUN[2], 300, 300, ROBOT_S, 0.12);
      fx1(out, `cloop${q2(u, 30)}`, 320, 320, (p) => fxClockLoop(p, u), hp[0] + cam.right.x * 0.42, hp[1] + 0.12, hp[2] + cam.right.z * 0.42, 0.5 * kk, 0.5 * kk);
    }
    const u = (t * 0.6) % 1, zp = onCard(cam.pos, BOT_DUN[0], 0, BOT_DUN[2], 120, 360, ROBOT_S, 0.12);
    fx1(out, `zzz${Math.floor(u * 16)}`, 256, 256, (p) => fxZzz(p, u), zp[0], zp[1], zp[2], 0.32, 0.32);
    return;
  }
  const c = scrPt("dungeon", 0, -0.05);
  for (let i = 0; i < 2; i++) { const u = ((t - W.dungeon) * 0.55 + i * 0.5) % 1; fx1(out, `bub${Math.floor(u * 20)}`, 256, 256, (p) => fxBub(p, u), c[0] + cam.right.x * (i ? 0.16 : -0.14), c[1] + 0.02 + 0.06 * i, c[2] + 0.03, 0.22, 0.22); }
  if (at(t, W.swamp)) powAt(out, t, W.swamp - 0.04, [c[0] - cam.right.x * 0.3, c[1] + 0.28, c[2] + 0.05], 0.3);
};

// ---------------- 7: the master key pops out; he grabs it; ALARM ----------------
const trap = (cam: CamInfo, out: Stage, t: number) => {
  const ky = at(t, W.master2), gr = at(t, W.grab), al = at(t, W.alarm);
  const pose: RobotPose = al ? { ...TET_P, la: 140, le: -20, ra: 150, re: -10, face: "wide", head: -6 * Math.sin(t * 9) }
    : gr ? { ...TET_P, la: 40, le: 30, ra: 150, re: -10, face: "star", head: 6 }
    : ky ? { ...TET_P, ...mash(t, 6, 0.5), face: "heart", look: 14, head: 8 }
    : { ...TET_P, ...mash(t, 12), face: "star", head: 6 * Math.sin(t * 5) };
  robot(cam, out, BOT_TET, al ? 0.06 * Math.abs(Math.sin((t - W.alarm) * 12)) : 0, pose, t, 1);
  playerRow(cam, out, t, al, ["frog", "dungeon", "inv"]);
  if (ky) {
    // the key rises out of the coin door, hangs there, then sits in his raised hand
    const cab = cabOf("tetris"), door: V3 = [ROOM + cab.x, 0.45, cab.z + 0.5];
    const rise = clamp01((t - W.master2) / 0.6), hand = onCard(cam.pos, BOT_TET[0], 0, BOT_TET[2], 485, 515, ROBOT_S, 0.18);
    let kp: V3 = [door[0], door[1] + 0.55 * smooth(rise), door[2]];
    if (gr) { const g = smooth((t - W.grab) / 0.2); kp = [kp[0] + (hand[0] - kp[0]) * g, kp[1] + (hand[1] - kp[1]) * g, kp[2] + (hand[2] - kp[2]) * g]; }
    const gl = at(t, W.trap) && !al ? (Math.floor(t * 8) % 2) : 0;
    fx1(out, `key|${gl}`, 360, 160, (p) => fxKey(p, gl), kp[0], kp[1], kp[2], 0.5, 0.22, gr ? -0.5 : 0);
    if (!gr) sparkRing(cam, out, t, kp, 0.3, 4, 0.1, W.master2);
  }
  if (al) {
    const kk = pop(t - W.alarm + 0.04, 1.2), hp = onCard(cam.pos, BOT_TET[0], 0, BOT_TET[2], 300, 280, ROBOT_S, 0.15);
    fx1(out, `siren${Math.floor(t * 6) % 2}`, 300, 300, (p) => fxSiren(p, Math.floor(t * 6) % 2), hp[0] - cam.right.x * 0.1, hp[1] + 0.12, hp[2] - cam.right.z * 0.1, 0.46 * kk, 0.46 * kk);
  }
};

// ---------------- 8: would you guard your computer with Tetris? ----------------
const ending = (cam: CamInfo, out: Stage, t: number) => {
  const sd = at(t, W.send);
  const wave = sd ? { la: 20, le: 30, ra: 150 + 18 * Math.sin((t - W.send) * 9), re: -20 } : mash(t, 12);
  robot(cam, out, BOT_TET, 0, { ...TET_P, ...wave, face: sd ? "happy" : "star", head: sd ? 6 : 5 * Math.sin(t * 5) }, t, 1);
  playerRow(cam, out, t, false, []);
  const kp = onCard(cam.pos, BOT_TET[0], 0, BOT_TET[2], 150, 800, ROBOT_S, 0.16);
  fx1(out, "key|0", 360, 160, (p) => fxKey(p, 0), kp[0], kp[1], kp[2], 0.34, 0.15, 0.6);
  if (at(t, W.gamer)) sparkRing(cam, out, t, onCard(cam.pos, BOT_TET[0], 0, BOT_TET[2], 300, 420, ROBOT_S, 0.2), 0.45, 5, 0.14, W.gamer);
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  [hook, cloud, fast, spin, pong, dungeon, trap, ending][id - 1](cam, out, t);
  return out;
};
export { FPS, smooth };
void fxBurst; void rrect; void INK; void smooth; void fxShake; void fxSweat; void person; void viewOf; void BOT_INV; void fxLoading; void fxNoWifi; void fxAlert;
