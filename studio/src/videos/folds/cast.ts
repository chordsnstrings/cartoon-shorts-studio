// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, INK, rrect } from "./toon";
import { FPS, SHOTS, W, smooth, clamp01, at, SCREEN, STREAMCAM, ST, OWN, GAUGE, RIG, HW, PH, PY, rigAt } from "./story";
import { fxSparkle, fxShake, fxClock, fxPow } from "./robot";
import { fxSpark, fxSweat, fxFold, fxCal, fxHingeV, fxRec, fxWire } from "./duo_fx";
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

// ================= the folds short's cast =================
type FoldMode = "dark" | "on" | "line";
const who = (i: number, o: Outfit) => ({ i, o, okey: JSON.stringify(o) });
/** the test host: white lab coat, dark hair */
const HOST: Outfit = { jacket: "#f4f1ea", pants: "#3b3f52", boots: "#2b2630", hat: "hair", hair: "#2a2020", skin: "#e8b48a", buttons: "#9aa3b8", dress: "#f4f1ea" };
const OWNERS: Outfit[] = [
  { jacket: "#f08a2c", pants: "#3b3f52", boots: "#2b2630", hat: "hair", hair: "#7a3b2a", skin: "#ffe2c2", dress: "#f08a2c" },
  { jacket: "#2fa39a", pants: "#3b3f52", boots: "#2b2630", hat: "cap", cap: "#e8483c", skin: "#c99067" },
  { jacket: "#e8483c", pants: "#2b2d42", boots: "#2b2630", hat: "hair", hair: "#e0b040", skin: "#f5c9a0", dress: "#e8483c" },
  { jacket: "#f2c43a", pants: "#3b5b9a", boots: "#2b2630", hat: "hair", hair: "#3a2a2a", skin: "#a8744f" },
];
const fx1 = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, rot = 0, soft = false) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h, rot, soft });
/** world point of a canvas point (cx, cy) on a camera-facing card of scale s standing at (x, y, z), nudged toward the camera */
export const onCard = (cam: { x: number; z: number }, x: number, y: number, z: number, cx: number, cy: number, s = 1, fwd = 0.06): [number, number, number] => {
  const dx = cam.x - x, dz = cam.z - z, n = Math.hypot(dx, dz) || 1, rx = dz / n, rz = -dx / n;
  const u = (cx - 300) * SU * s, v = (975 - cy) * SU * s;
  return [x + rx * u + (dx / n) * fwd, y + v, z + rz * u + (dz / n) * fwd];
};
const standP = (cam: CamInfo, out: Stage, i: number, o: Outfit, p: [number, number, number], fo: FrontOpts, t: number, shadow = true, swaps: number[] = []) => {
  out.places.push(person(cam, who(i, o), p[0], p[1], p[2], { side: false, mirror: false }, { mode: "stand", ...fo, blink: lidAt(t, i, swaps) }, {}));
  if (shadow) blob(out, p[0], p[1], p[2], 1, 0.9);
};
const pop = (d: number, k = 1.15) => (d < 0 ? 0 : d < 0.22 ? Math.sin((d / 0.22) * Math.PI * 0.5) * k : 1);
const sweat = (out: Stage, t: number, x: number, y: number, z: number, t0 = 0, s = 1) => {
  const u = ((t - t0) * 1.3) % 1;
  fx1(out, "sweat", 128, 160, fxSweat, x, y - 0.25 * u, z, 0.09 * s, 0.11 * s);
};
const shake = (out: Stage, t: number, x: number, y: number, z: number, s = 0.8) => {
  const k = Math.floor(t * 15) % 3;
  fx1(out, `sh${k}`, 256, 256, fxShake, x, y, z, s, s, k * 0.4 - 0.4);
};
const q2 = (v: number, n = 24) => Math.round(v * n) / n;
/** an open / opening foldable held in both hands at canvas point (cx, cy) of the card at p */
const foldAtHand = (cam: CamInfo, out: Stage, p: [number, number, number], cx: number, cy: number, open: number, mode: FoldMode, k: number, s = 1.4, fwd = 0.16) => {
  const [x, y, z] = onCard(cam.pos, p[0], p[1], p[2], cx, cy, 1, fwd);
  const o = q2(open), kk = q2(k);
  fx1(out, `fold|${o}|${mode}|${kk}`, 512, 448, (pp) => fxFold(pp, o, mode, kk), x, y, z, 0.26 * s, 0.2275 * s);
  return [x, y, z] as [number, number, number];
};
type P2 = [number, number];
const hands = (cy: number, s = 1.4): [P2, P2] => [[300 - 60 * s, cy + 18], [300 + 60 * s, cy + 18]];
const head = (cam: CamInfo, p: [number, number, number]) => onCard(cam.pos, p[0], 0, p[2], 300, 230, 1, 0.1);
/** the rig's phone: top-centre of the hinge and the screen centre */
const HINGE_TOP: [number, number, number] = [RIG.x, PY + PH + 0.1, RIG.z + 0.03];
const SCR: [number, number, number] = [RIG.x - HW / 2, PY + PH / 2, RIG.z + 0.04];
const STAR: [number, number, number] = [GAUGE.x - GAUGE.w / 2 + GAUGE.w * (694 / 768), GAUGE.y, GAUGE.z + 0.03];
/** motion ticks either side of the flapping half */
const flapTicks = (out: Stage, t: number, s = 0.32) => { if (rigAt(SHOTS[0].id, t).run) shake(out, t, RIG.x + 0.02, PY + PH * 0.6, RIG.z + 0.12, s); };
/** a ring of sparkles around a point (lateral spread r, along the camera's right) */
const sparkRing = (cam: CamInfo, out: Stage, t: number, c: [number, number, number], r: number, n: number, sz: number, t0 = 0) => {
  for (let j = 0; j < n; j++) {
    const u = ((t - t0) * 1.3 + j / n) % 1, kk = Math.sin(u * Math.PI), a = (j / n) * Math.PI * 2 + 0.4;
    const ox = Math.cos(a) * r, oy = Math.sin(a) * r * 0.8;
    fx1(out, `sp${Math.floor(kk * 10)}`, 256, 256, (p) => fxSparkle(p, kk), c[0] + cam.right.x * ox, c[1] + oy, c[2] + cam.right.z * ox, sz, sz);
  }
};
const powAt = (out: Stage, t: number, t0: number, c: [number, number, number], s: number) => {
  const d = t - t0; if (d < 0 || d > 0.9) return;
  const u = q2(Math.min(1, d / 0.9), 20);
  const k = Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.5) * (1 - 0.4 * u);
  fx1(out, `bigsp${q2(k, 20)}`, 256, 256, (p) => fxSparkle(p, k), c[0], c[1], c[2] - 0.01, s * 0.8, s * 0.8);
};

// ---------------- 1: hook: the rig flaps, the gauge hits one million ----------------
const hook = (cam: CamInfo, out: Stage, t: number) => {
  const hit = at(t, W.million);
  standP(cam, out, 1, HOST, ST, { expr: hit ? "laugh" : "shock", look: hit ? 0 : -0.35, headTilt: hit ? 6 * Math.sin(t * 9) : -4,
    reach: hit ? [[175, 330], [425, 330]] : [[205, 520], [395, 520]] }, t, false, [W.million]);
  flapTicks(out, t);
  if (!hit) { const [hx, hy, hz] = head(cam, ST); sweat(out, t, hx + 0.22, hy + 0.05, hz, 0.2); }
  if (hit) { powAt(out, t, W.million - 0.04, STAR, 0.5); sparkRing(cam, out, t, [STAR[0], STAR[1], STAR[2] + 0.05], 0.32, 5, 0.17, W.million); sparkRing(cam, out, t, [SCR[0], SCR[1] + 0.1, SCR[2] + 0.1], 0.3, 4, 0.12, W.million); }
};

// ---------------- 2: the store: first folding phone, the cracking screens ----------------
const OWN_T = [7.45, 7.72, 7.98, 8.25];
const owners = (cam: CamInfo, out: Stage, t: number) => {
  if (at(t, W.first) && t < W.cracking) for (let j = 0; j < 4; j++) {
    const u = (t * 1.2 + j / 4) % 1, kk = Math.sin(u * Math.PI);
    fx1(out, `gs${Math.floor(kk * 10)}`, 256, 256, (p) => fxSparkle(p, kk), SCREEN.x - 1.6 + 1.1 * j, SCREEN.y + 0.9 - 0.7 * (j % 2), SCREEN.z + 0.3, 0.4, 0.4);
  }
  OWN.forEach((p, i) => {
    const t0 = OWN_T[i], bad = at(t, t0), k = bad ? clamp01((t - t0) / 1.0) : 0;
    standP(cam, out, 10 + i, OWNERS[i], p, { expr: bad ? (i % 2 ? "shock" : "pained") : "smile", look: bad ? 0 : -0.3 + 0.2 * i, headTilt: bad ? -5 : 3,
      reach: hands(440, 1.2) }, t, true, [t0]);
    const [px, py, pz] = foldAtHand(cam, out, p, 300, 440, 1, bad ? "line" : "on", k, 1.2);
    if (bad) {
      const d = t - t0;
      if (d < 0.3) fx1(out, `spk${i}${Math.floor(d * 30)}`, 512, 512, (pp) => fxSpark(pp, d / 0.3), px, py + 0.02, pz + 0.03, 0.36, 0.36);
      const [hx, hy, hz] = head(cam, p); sweat(out, t, hx + (i % 2 ? -0.22 : 0.22), hy + 0.05, hz, t0);
    }
  });
};

// ---------------- 3: the machine: open, shut, twenty thousand times a day ----------------
const machine = (cam: CamInfo, out: Stage, t: number) => {
  const pres = at(t, W.machine2) && t < W.twenty;
  standP(cam, out, 1, HOST, ST, { expr: at(t, W.twenty) ? "laugh" : "grin", look: -0.35, headTilt: 4,
    reach: pres ? [[95, 470], [400, 600]] : [[205, 560], [395, 560]] }, t, false, [W.twenty]);
  const k = 0.9 + 0.15 * Math.sin(t * 8);
  fx1(out, "rec", 128, 128, fxRec, STREAMCAM[0] + 0.06, STREAMCAM[1] + 0.45, STREAMCAM[2] + 0.02, 0.13 * k, 0.13 * k);
  if (at(t, W.twenty)) {
    const kk = pop(t - W.twenty + 0.04, 1.15), a = (t - W.twenty) * 9;
    fx1(out, `clk${Math.floor((a % 6.283) * 6)}`, 256, 256, (p) => fxClock(p, a), RIG.x - cam.right.x * 0.22, PY + PH + 0.16, RIG.z - cam.right.z * 0.22 + 0.1, 0.24 * kk, 0.24 * kk);
  }
};

// ---------------- 4: 400,000 folds: the hinge loses its snap ----------------
const hinge = (cam: CamInfo, out: Stage, t: number) => {
  const sn = at(t, W.snap);
  standP(cam, out, 1, HOST, ST, { expr: sn ? "nervous" : "neutral", look: -0.4, headTilt: sn ? -6 : 0, reach: [[205, 560], [395, 560]] }, t, false, [W.snap]);
  if (at(t, W.hinge)) {
    const kk = pop(t - W.hinge + 0.04, 1.15), droop = sn ? 0.35 * smooth((t - W.snap) / 0.3) : 0;
    const hp: [number, number, number] = [HINGE_TOP[0] - cam.right.x * 0.1, PY + PH + 0.09 - 0.03 * droop, HINGE_TOP[2] - cam.right.z * 0.1 + 0.05];
    fx1(out, "hingeV", 320, 240, fxHingeV, hp[0], hp[1], hp[2], 0.2 * kk, 0.15 * kk, droop);
    if (sn) sweat(out, t, hp[0] + cam.right.x * 0.12, hp[1] + 0.06, hp[2] + cam.right.z * 0.12, W.snap, 0.7);
  }
};

// ---------------- 5: the machine needs a repair: a worn-out wire ----------------
const repair = (cam: CamInfo, out: Stage, t: number) => {
  const stop = W.machine3 + 0.1, jam = t >= stop - LEAD, wire = at(t, W.worn), lol = t > 18.55;
  standP(cam, out, 1, HOST, ST, { expr: wire ? "grin" : lol ? "laugh" : jam ? "shock" : "neutral", look: wire ? 0 : -0.35, headTilt: lol && !wire ? 7 * Math.sin(t * 10) : 0,
    reach: wire ? [[205, 560], [430, 330]] : [[205, 560], [395, 560]] }, t, false, [stop, 18.55, W.worn]);
  if (!jam) flapTicks(out, t);
  const d = t - stop;
  if (d >= 0 && d < 1.0) for (let j = 0; j < 4; j++) {
    const u = (d * 2.6 + j * 0.27) % 1, kk = Math.sin(u * Math.PI), a = j * 1.6 + 0.3;
    fx1(out, `sp${Math.floor(kk * 10)}`, 256, 256, (p) => fxSparkle(p, kk), RIG.x + 0.02 + cam.right.x * 0.12 * Math.cos(a), PY + 0.03 + 0.1 * Math.sin(a) + 0.12 * u, RIG.z + 0.08 + cam.right.z * 0.12 * Math.cos(a), 0.2, 0.2);
  }
  if (jam && !wire) { const [hx, hy, hz] = head(cam, ST); sweat(out, t, hx - 0.22, hy + 0.05, hz, stop); }
  if (wire) {
    const kk = pop(t - W.worn + 0.04, 1.1), [x, y, z] = onCard(cam.pos, ST[0], 0, ST[2], 516, 360, 1, 0.14);
    fx1(out, "wire", 384, 256, fxWire, x, y, z, 0.45 * kk, 0.3 * kk);
    const [fx_, fy, fz] = onCard(cam.pos, ST[0], 0, ST[2], 516 + 94, 360 + 10, 1, 0.16), sk = 0.6 + 0.4 * Math.abs(Math.sin(t * 9));
    fx1(out, `wsp${Math.round(sk * 10)}`, 256, 256, (p) => fxSparkle(p, sk), fx_, fy, fz, 0.14, 0.14);
  }
};

// ---------------- 6: one million: the screen still works ----------------
const million = (cam: CamInfo, out: Stage, t: number) => {
  const hit = at(t, W.million2), scr = at(t, W.screen);
  standP(cam, out, 1, HOST, ST, { expr: hit ? "laugh" : "grin", look: hit ? 0 : -0.3, headTilt: hit ? 6 * Math.sin(t * 9) : 3,
    reach: hit ? [[175, 330], [425, 330]] : [[205, 560], [395, 560]] }, t, false, [W.million2]);
  if (!scr) flapTicks(out, t);
  if (hit && !scr) { powAt(out, t, W.million2 - 0.04, STAR, 0.5); sparkRing(cam, out, t, [STAR[0], STAR[1], STAR[2] + 0.05], 0.32, 5, 0.17, W.million2); }
  if (scr) sparkRing(cam, out, t, [SCR[0], SCR[1] + 0.02, SCR[2] + 0.02], 0.25, 5, 0.07, W.screen);
};

// ---------------- 7: about 27 years of normal folding ----------------
const years = (cam: CamInfo, out: Stage, t: number) => {
  const u = clamp01((t - W.twentyseven + 0.1) / 2.0), fo = 0.25 + 0.75 * (0.5 - 0.5 * Math.cos(t * 4.2));
  standP(cam, out, 1, HOST, ST, { expr: at(t, W.years) ? "smile" : "grin", look: 0, headTilt: 4 * Math.sin(t * 2), reach: hands(470) }, t, false, [W.years]);
  foldAtHand(cam, out, ST, 300, 470, fo, "on", 0);
  if (at(t, W.twentyseven)) {
    const kk = pop(t - W.twentyseven + 0.04, 1.15), fl = (t * 3.2) % 1;
    const [x, y, z] = onCard(cam.pos, ST[0], 0, ST[2], 160, -10, 1, 0.2);
    fx1(out, `cal${q2(fl, 20)}`, 320, 320, (p) => fxCal(p, fl), x, y, z, 0.36 * kk, 0.36 * kk);
    const [x2, y2, z2] = onCard(cam.pos, ST[0], 0, ST[2], 450, -10, 1, 0.2), a = u * 40;
    fx1(out, `clk${Math.floor((a % 6.283) * 6)}`, 256, 256, (p) => fxClock(p, a), x2, y2, z2, 0.3 * kk, 0.3 * kk);
  }
};

// ---------------- 8: would you trust the fold? ----------------
const ending = (cam: CamInfo, out: Stage, t: number) => {
  const sd = at(t, W.send), tr = at(t, W.trust);
  standP(cam, out, 1, HOST, ST, { expr: sd ? "laugh" : tr ? "nervous" : "grin", look: sd ? 0 : tr ? -0.4 : 0, headTilt: sd ? 0 : tr ? 7 : 3,
    reach: sd ? [[205, 560], [425, 440 + 10 * Math.sin((t - W.send) * 8)]] : [[205, 560], [395, 560]] }, t, false, [W.trust, W.send]);
  flapTicks(out, t);
  if (tr && !sd) { const [hx, hy, hz] = head(cam, ST); sweat(out, t, hx + 0.22, hy + 0.05, hz, W.trust); }
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  [hook, owners, machine, hinge, repair, million, years, ending][id - 1](cam, out, t);
  return out;
};
export { FPS, smooth };
void fxBurst; void rrect; void INK; void smooth;
