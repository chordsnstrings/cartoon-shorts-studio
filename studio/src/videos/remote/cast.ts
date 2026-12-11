// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, INK, rrect } from "./toon";
import { FPS, SHOTS, W, smooth, clamp01, at, TV, HERO, ROOMIE, ISLAND, HOUSE, ROUTER, SPEAKER, TABLE_R, ROOM } from "./story";
import { fxSparkle, fxShake, fxPow, fxWaves, fxZzz, fxWeb, fxLoading, fxNoWifi } from "./robot";
import { fxSpark, fxSweat, fxCal, fxPhone, fxWifi } from "./duo_fx";
import { fxRemote, fxEarX, fxCloudFace, fxSun, fxMoon, fxPlug, fxMute, fxPotato, fxClockLoop } from "./remote_fx";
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

// ================= the remote short's cast =================
type V3 = [number, number, number];
const who = (i: number, o: Outfit) => ({ i, o, okey: JSON.stringify(o) });
/** the hero: teal hoodie, dark hair, white socks */
const HERO_O: Outfit = { jacket: "#2fa39a", pants: "#3b3f52", boots: "#f4f1ea", hat: "hair", hair: "#3a2a2a", skin: "#c99067" };
const ROOMIE_O: Outfit = { jacket: "#e8604c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "hair", hair: "#e0b040", skin: "#f5c9a0", dress: "#e8604c" };
const fx1 = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, rot = 0, soft = false) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h, rot, soft });
/** world point of a canvas point (cx, cy) on a camera-facing card of scale s standing at (x, y, z), nudged toward the camera */
export const onCard = (cam: { x: number; z: number }, x: number, y: number, z: number, cx: number, cy: number, s = 1, fwd = 0.06): V3 => {
  const dx = cam.x - x, dz = cam.z - z, n = Math.hypot(dx, dz) || 1, rx = dz / n, rz = -dx / n;
  const u = (cx - 300) * SU * s, v = (975 - cy) * SU * s;
  return [x + rx * u + (dx / n) * fwd, y + v, z + rz * u + (dz / n) * fwd];
};
const seatP = (cam: CamInfo, out: Stage, i: number, o: Outfit, p: V3, fo: FrontOpts, t: number, swaps: number[] = []) => {
  out.places.push(person(cam, who(i, o), p[0], p[1], p[2], { side: false, mirror: false }, { mode: "sit", ...fo, blink: lidAt(t, i, swaps) }, {}));
};
const standP = (cam: CamInfo, out: Stage, i: number, o: Outfit, p: V3, fo: FrontOpts, t: number, swaps: number[] = []) => {
  out.places.push(person(cam, who(i, o), p[0], p[1], p[2], { side: false, mirror: false }, { mode: "stand", ...fo, blink: lidAt(t, i, swaps) }, {}));
  blob(out, p[0], p[1], p[2], 1, 0.9);
};
const pop = (d: number, k = 1.15) => (d < 0 ? 0 : d < 0.22 ? Math.sin((d / 0.22) * Math.PI * 0.5) * k : 1);
const q2 = (v: number, n = 24) => Math.round(v * n) / n;
const sweat = (out: Stage, t: number, x: number, y: number, z: number, t0 = 0, s = 1) => {
  const u = ((t - t0) * 1.3) % 1;
  fx1(out, "sweat", 128, 160, fxSweat, x, y - 0.25 * u, z, 0.09 * s, 0.11 * s);
};
/** head centre of a seated card */
const headS = (cam: CamInfo, p: V3) => onCard(cam.pos, p[0], p[1], p[2], 300, 500, 1, 0.1);
/** the remote in the hand at canvas (cx, cy) of the card at p: the card is centred a little above the hand */
const remoteAt = (cam: CamInfo, out: Stage, p: V3, cx: number, cy: number, mode: "plain" | "ice" | "glow", k = 1, fwd = 0.22, sz = 1) => {
  const [x, y, z] = onCard(cam.pos, p[0], p[1], p[2], cx, cy - 34, 1, fwd);
  fx1(out, `remote|${mode}`, 256, 640, (pp) => fxRemote(pp, mode), x, y, z, 0.1 * k * sz, 0.25 * k * sz);
  return [x, y + 0.11 * k * sz, z] as V3;
};
/** a ring of sparkles around a point (lateral spread r, along the camera's right) */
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
/** signal arcs flying from the remote tip toward the camera (they fade: nothing answers) */
const signal = (cam: CamInfo, out: Stage, t: number, tip: V3, s = 0.16) => {
  const u = (t * 1.6) % 1;
  fx1(out, `wv${Math.floor(u * 12)}`, 256, 256, (p) => fxWaves(p, u, "#7ff6ff"), tip[0], tip[1] + 0.06, tip[2], s, s);
};
const JAB = (t: number, t0: number) => { const d = (t - t0) % 0.42; return d < 0.12 ? -26 * Math.sin((d / 0.12) * Math.PI) : 0; };

// ---------------- 1: hook: he jabs the remote at us ----------------
const hook = (cam: CamInfo, out: Stage, t: number) => {
  const jy = JAB(t, W.press - 0.06);
  seatP(cam, out, 1, HERO_O, HERO, { expr: t < W.channel ? "stern" : "nervous", look: 0, headTilt: -5, tilt: 3, reach: [[190, 760], [420, 690 + jy]] }, t, [W.channel]);
  const tip = remoteAt(cam, out, HERO, 420, 690 + jy, "plain", 1, 0.55, 1.35);
  signal(cam, out, t, tip, 0.2);
};

// ---------------- 2: TV + clock: ten minutes... then the channel flips ----------------
const tvclock = (cam: CamInfo, out: Stage, t: number) => {
  const c: V3 = [TV.x, TV.y, TV.z - 0.12];
  if (at(t, W.later)) { powAt(out, t, W.later - 0.04, [c[0] + cam.right.x * 0.55, c[1] + 0.32, c[2] - 0.05], 0.55); sparkRing(cam, out, t, c, 0.7, 6, 0.16, W.later); }
};

// ---------------- 3: both on the couch: the remotes went deaf ----------------
const deaf = (cam: CamInfo, out: Stage, t: number) => {
  const d = at(t, W.deaf), j1 = d ? 0 : JAB(t, 4.4), j2 = d ? 0 : JAB(t, 4.6);
  seatP(cam, out, 1, HERO_O, HERO, { expr: d ? "shock" : "stern", look: d ? 0 : -0.2, headTilt: d ? -6 : -3, reach: [[190, 760], [420, 690 + j1]] }, t, [W.deaf]);
  seatP(cam, out, 2, ROOMIE_O, ROOMIE, { expr: d ? "shock" : "nervous", look: d ? 0 : 0.2, headTilt: d ? 6 : 4, reach: [[180, 690 + j2], [410, 760]] }, t, [W.deaf]);
  const t1 = remoteAt(cam, out, HERO, 420, 690 + j1, "plain"), t2 = remoteAt(cam, out, ROOMIE, 180, 690 + j2, "plain");
  if (!d) { signal(cam, out, t, t1, 0.13); signal(cam, out, t + 0.3, t2, 0.13); }
  if (at(t, W.smart)) { const k = 0.5 + 0.5 * Math.sin(t * 5); fx1(out, "hubglow", 256, 256, (p) => fxSparkle(p, 0.5), TABLE_R.x - 0.12, TABLE_R.y + 0.12, TABLE_R.z + 0.2, 0.12 * k + 0.04, 0.12 * k + 0.04); }
  if (d) {
    const kk = pop(t - W.deaf + 0.04);
    const mid: V3 = [(HERO[0] + ROOMIE[0]) / 2, HERO[1] + 1.62, (HERO[2] + ROOMIE[2]) / 2 + 0.1];
    fx1(out, "earx", 256, 256, fxEarX, mid[0], mid[1] + 0.05, mid[2], 0.62 * kk, 0.62 * kk);
  }
};

// ---------------- 4 + 10: the cloud island ----------------
const CLOUD_FACE: V3 = [ISLAND[0] - 0.3, ISLAND[1] - 0.05, ISLAND[2] + 5.75];
const HOUSE_TOP: V3 = [HOUSE.x, HOUSE.y + 1.4 + 0.9, HOUSE.z + 1.0];
const SOCKET: V3 = [HOUSE.x + HOUSE.w / 2 - 0.15, HOUSE.y - 1.2 + 0.62, HOUSE.z + HOUSE.d / 2 + 0.3];
const cloud = (cam: CamInfo, out: Stage, t: number) => {
  const off = at(t, W.offline);
  fx1(out, `cface|${off ? "asleep" : "awake"}`, 512, 256, (p) => fxCloudFace(p, off ? "asleep" : "awake"), CLOUD_FACE[0], CLOUD_FACE[1], CLOUD_FACE[2], 2.6, 1.3);
  // signal arcs climbing from below up to the house ("they lean on the company's cloud")
  if (at(t, W.lean) && !off) for (let j = 0; j < 4; j++) {
    const u = ((t - W.lean) * 0.7 + j / 4) % 1;
    const x = HOUSE.x + 2.6 - 2.0 * u, y = ISLAND[1] - 4.5 + 6.5 * u, z = HOUSE.z + 7.5 - 6.0 * u;
    fx1(out, `wvup${Math.floor(((t * 1.6) % 1) * 12)}`, 256, 256, (p) => fxWaves(p, (t * 1.6) % 1, "#7ff6ff"), x, y, z, 2.4, 2.4);
  }
  if (at(t, W.wednesday) && t < W.offline + 0.4) {
    const kk = pop(t - W.wednesday + 0.04), fl = clamp01((t - W.wednesday) / 0.6);
    fx1(out, `cal${q2(fl, 10)}`, 320, 320, (p) => fxCal(p, fl), HOUSE.x - 2.6, HOUSE.y + 2.3, HOUSE.z + 1.5, 1.3 * kk, 1.3 * kk);
  }
  if (off) {
    if (t < W.offline + 0.7) sparkRing(cam, out, t, SOCKET, 0.45, 4, 0.35, W.offline);
    const u = (t * 0.8) % 1;
    fx1(out, `zzz${Math.floor(u * 16)}`, 256, 256, (p) => fxZzz(p, u), CLOUD_FACE[0] + 1.9, CLOUD_FACE[1] + 1.1, CLOUD_FACE[2] + 0.2, 1.0, 1.0);
  }
};
const back = (cam: CamInfo, out: Stage, t: number) => {
  const mode = at(t, W.day) ? "awake" : at(t, W.back) ? "waking" : "asleep";
  fx1(out, `cface|${mode}`, 512, 256, (p) => fxCloudFace(p, mode), CLOUD_FACE[0], CLOUD_FACE[1], CLOUD_FACE[2], 2.6, 1.3);
  if (mode === "asleep") { const u = (t * 0.8) % 1; fx1(out, `zzz${Math.floor(u * 16)}`, 256, 256, (p) => fxZzz(p, u), CLOUD_FACE[0] + 1.9, CLOUD_FACE[1] + 1.1, CLOUD_FACE[2] + 0.2, 1.0, 1.0); }
  if (at(t, W.logitech2)) {
    const kk = pop(t - W.logitech2 + 0.04), u = clamp01((t - W.logitech2) / (W.day - W.logitech2 + 0.3));
    fx1(out, `cloop${q2(u, 30)}`, 320, 320, (p) => fxClockLoop(p, u), HOUSE_TOP[0] - 2.4, HOUSE_TOP[1] + 0.2, HOUSE_TOP[2], 1.7 * kk, 1.7 * kk);
  }
  if (at(t, W.back)) sparkRing(cam, out, t, [HOUSE.x - 0.6, HOUSE.y + 0.1, HOUSE.z + HOUSE.d / 2 + 0.4], 1.6, 5, 0.5, W.back);
};

// ---------------- 5: froze / the app died / the speaker went quiet ----------------
const froze = (cam: CamInfo, out: Stage, t: number) => {
  const fr = at(t, W.froze), dd = at(t, W.died), vs = at(t, W.voice), st = at(t, W.stopped);
  seatP(cam, out, 1, HERO_O, HERO, { expr: st ? "dazed" : dd ? "pained" : fr ? "shock" : "stern", look: vs ? -0.55 : 0, headTilt: st ? 8 : fr ? -5 : 0,
    reach: [[170, 700], [430, 700]] }, t, [W.froze, W.died, W.stopped]);
  remoteAt(cam, out, HERO, 430, 700, fr ? "ice" : "plain", fr ? 1.15 : 1);
  if (fr && t < W.froze + 0.5) sparkRing(cam, out, t, onCard(cam.pos, HERO[0], HERO[1], HERO[2], 430, 640, 1, 0.3), 0.16, 4, 0.08, W.froze);
  const [px, py, pz] = onCard(cam.pos, HERO[0], HERO[1], HERO[2], 170, 680, 1, 0.22);
  const pm = dd ? "x" : "spin";
  fx1(out, `phone|${pm}|${pm === "spin" ? Math.floor(t * 8) % 8 : 0}`, 256, 448, (p) => fxPhone(p, pm, (t * 1.0) % 1), px, py, pz, 0.12, 0.21);
  if (dd && t < W.died + 0.35) { const d = t - W.died; fx1(out, `spk${Math.floor(d * 30)}`, 512, 512, (pp) => fxSpark(pp, d / 0.35), px, py, pz + 0.02, 0.3, 0.3); }
  if (vs) {
    const sp: V3 = [SPEAKER[0], SPEAKER[1] + 0.2, SPEAKER[2]];
    if (!st) { const u = (t * 1.4) % 1; fx1(out, `wvs${Math.floor(u * 12)}`, 256, 256, (p) => fxWaves(p, u, "#5ad8ff"), sp[0], sp[1] + 0.12, sp[2] + 0.05, 0.22, 0.22); }
    else { const kk = pop(t - W.stopped + 0.04); fx1(out, "mute", 256, 256, fxMute, sp[0] - cam.right.x * 0.2, sp[1] + 0.26, sp[2] + 0.1 - cam.right.z * 0.2, 0.36 * kk, 0.36 * kk); }
  }
};

// ---------------- 6: the TV shows the status page: silent ----------------
const status = (cam: CamInfo, out: Stage, t: number) => {
  const c: V3 = [TV.x, TV.y, TV.z - 0.1];
  const u = at(t, W.silent) ? 0 : (t * 0.9) % 1;
  fx1(out, `load${Math.floor(u * 8)}`, 256, 256, (p) => fxLoading(p, u), c[0] - cam.right.x * 0.52, c[1] + 0.5, c[2], 0.26, 0.26);
  if (at(t, W.silent)) { const v = ((t - W.silent) * 0.8) % 1; fx1(out, `zzz${Math.floor(v * 16)}`, 256, 256, (p) => fxZzz(p, v), c[0] + cam.right.x * 0.5, c[1] + 0.55, c[2], 0.4, 0.4); }
};

// ---------------- 7: two days on the couch ----------------
const days = (cam: CamInfo, out: Stage, t: number) => {
  seatP(cam, out, 1, HERO_O, HERO, { expr: "dazed", look: 0, headTilt: 12, tilt: -5, reach: [[200, 790], [400, 790]] }, t);
  remoteAt(cam, out, HERO, 400, 790, "plain", 0.9, 0.18);
  for (const [cx, cy, rot, s] of [[70, 330, 0, 0.55], [560, 360, 1.57, 0.45]] as const) {
    const [x, y, z] = onCard(cam.pos, HERO[0], HERO[1], HERO[2], cx, cy, 1, -0.05);
    fx1(out, "web", 256, 256, fxWeb, x, y, z, s, s, rot);
  }
  // sun, moon, sun, moon over his head, quickly
  const k = Math.floor(Math.max(0, t - 21.15) / 0.33) % 4, kk = pop((t - 21.15) % 0.33 + 0.1, 1.05);
  const [x, y, z] = onCard(cam.pos, HERO[0], HERO[1], HERO[2], 300, 250, 1, 0.15);
  fx1(out, k % 2 ? "moon" : "sun", 256, 256, k % 2 ? fxMoon : fxSun, x, y, z, 0.32 * kk, 0.32 * kk);
};

// ---------------- 8: he pulls the router's plug ----------------
const PULL: V3 = [ROOM + 1.3, 0, -2.25];
const pull = (cam: CamInfo, out: Stage, t: number) => {
  const cut = at(t, W.cut), net = at(t, W.internet);
  standP(cam, out, 3, HERO_O, PULL, { expr: net ? "laugh" : cut ? "grin" : "stern", look: cut ? 0 : 0.5, headTilt: net ? 5 * Math.sin(t * 9) : 0,
    reach: cut ? [[205, 600], [480, 230]] : [[205, 600], [560, 590]] }, t, [W.cut, W.internet]);
  if (cut) {
    const kk = pop(t - W.cut + 0.04), [x, y, z] = onCard(cam.pos, PULL[0], 0, PULL[2], 490, 160, 1, 0.14);
    fx1(out, "plug", 256, 256, fxPlug, x, y, z, 0.26 * kk, 0.26 * kk);
    powAt(out, t, W.cut - 0.04, [ROUTER[0], ROUTER[1] + 0.12, ROUTER[2] + 0.15], 0.4);
  }
  if (net) { const kk = pop(t - W.internet + 0.04); fx1(out, "nowifi", 256, 256, fxNoWifi, ROUTER[0] + 0.05, ROUTER[1] + 0.48, ROUTER[2] + 0.15, 0.3 * kk, 0.3 * kk); }
  else if (!cut) { const u = (t * 1.2) % 1; fx1(out, `wifi${Math.floor(u * 4)}`, 256, 256, (p) => fxWifi(p, u), ROUTER[0] + 0.05, ROUTER[1] + 0.48, ROUTER[2] + 0.15, 0.26, 0.26); }
};

// ---------------- 9: the TV flips channels instantly ----------------
const flips = (cam: CamInfo, out: Stage, t: number) => {
  const c: V3 = [TV.x, TV.y, TV.z - 0.12];
  // POV: the remote in the foreground, lower right, pressed; a burst at every instant flip
  const fwd = new THREE.Vector3(c[0] - cam.pos.x, c[1] - cam.pos.y, c[2] - cam.pos.z).normalize();
  const press = at(t, W.remembered) && ((t - W.remembered) % 0.25) < 0.08;
  const rp: V3 = [cam.pos.x + fwd.x * 0.75 + cam.right.x * 0.13, cam.pos.y - 0.27 - (press ? 0.012 : 0), cam.pos.z + fwd.z * 0.75 + cam.right.z * 0.13];
  fx1(out, `remote|glow`, 256, 640, (pp) => fxRemote(pp, "glow"), rp[0], rp[1], rp[2], 0.1, 0.25, -0.35);
  if (!at(t, W.remembered)) { const u = (t * 1.6) % 1; fx1(out, `wv${Math.floor(u * 12)}`, 256, 256, (p) => fxWaves(p, u, "#7ff6ff"), rp[0] - cam.right.x * 0.03, rp[1] + 0.16, rp[2], 0.08, 0.08, -0.35); }
  if (at(t, W.remembered)) {
    sparkRing(cam, out, t, c, 0.75, 6, 0.17, W.remembered);
    const k = Math.floor((t - W.remembered) / 0.25);
    powAt(out, t, W.remembered + k * 0.25 - 0.04, [c[0] + cam.right.x * (k % 2 ? 0.5 : -0.5), c[1] + 0.36, c[2]], 0.42);
  }
};

// ---------------- 11: would you trust it? couch potato ----------------
const ending = (cam: CamInfo, out: Stage, t: number) => {
  const tr = at(t, W.trust), sd = at(t, W.send), cp = at(t, W.couch);
  seatP(cam, out, 1, HERO_O, HERO, { expr: cp ? "laugh" : sd ? "grin" : tr ? "nervous" : "smile", look: 0, headTilt: cp ? 5 * Math.sin(t * 9) : tr ? 7 : 2,
    reach: sd ? [[170, 740], [470, 600 + 8 * Math.sin((t - W.send) * 9)]] : [[170, 740], [430, 690]] }, t, [W.trust, W.send, W.couch]);
  const tip = remoteAt(cam, out, HERO, sd ? 170 : 430, sd ? 740 : 690, sd ? "plain" : "glow", 1, 0.22);
  if (at(t, W.needs) && !sd) { const kk = pop(t - W.needs + 0.04), u = (t * 1.2) % 1; fx1(out, `wifi${Math.floor(u * 4)}`, 256, 256, (p) => fxWifi(p, u), tip[0], tip[1] + 0.2, tip[2], 0.24 * kk, 0.24 * kk); }
  if (tr && !sd) { const [hx, hy, hz] = headS(cam, HERO); sweat(out, t, hx - cam.right.x * 0.24, hy + 0.08, hz - cam.right.z * 0.24, W.trust); }
  if (cp) {
    const kk = pop(t - W.couch + 0.04, 1.2), pp = onCard(cam.pos, HERO[0], HERO[1], HERO[2], 660, 740, 1, 0.12);
    fx1(out, "potato", 320, 256, fxPotato, pp[0], pp[1] + 0.05, pp[2], 0.58 * kk, 0.464 * kk);
    if (t < W.couch + 0.6) sparkRing(cam, out, t, pp, 0.28, 4, 0.1, W.couch);
  }
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  [hook, tvclock, deaf, cloud, froze, status, days, pull, flips, back, ending][id - 1](cam, out, t);
  return out;
};
export { FPS, smooth };
void fxBurst; void rrect; void INK; void smooth; void fxShake; void fxSpark;
