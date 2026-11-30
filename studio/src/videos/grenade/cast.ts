// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, INK, rrect } from "./toon";
import { FPS, SHOTS, W, clamp01, at, V3, ENG1, ENG3, ENG5, ENG7, CAR, SHIELD_Y, BLAST, BOOM_T0, REPLAY_T0, BARRIER } from "./story";
import { fxClock, fxSparkle, fxPow } from "./robot";
import { fxBurst } from "./toon";
import { fxThermo, fxQ, fxStar, fxCheck } from "./dfx";
import { fxBlast, fxStreak, fxShard, fxCell, fxDrop, fxPoof, fxLock, fxPower, fxAlert } from "./gfx";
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

// ================= the grenade short's cast =================
const who = (i: number, o: Outfit) => ({ i, o, okey: JSON.stringify(o) });
const ENGA: Outfit = { jacket: "#f08a24", pants: "#3b4a6a", boots: "#2b2630", hat: "cap", cap: "#f2d23a", skin: "#f5d2b0", belt: "#eef2f4" };
const ENGB: Outfit = { jacket: "#f08a24", pants: "#4a4e60", boots: "#5a3b2a", hat: "cap", cap: "#f2d23a", skin: "#c98f6a", build: "stout", belt: "#eef2f4" };
const fx1 = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, rot = 0, soft = false) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h, rot, soft });
const standP = (cam: CamInfo, out: Stage, i: number, o: Outfit, p: V3, fo: FrontOpts, t: number, shadow = true) => {
  out.places.push(person(cam, who(i, o), p[0], p[1], p[2], { side: false, mirror: false }, { mode: "stand", ...fo, blink: lidAt(t, i) }, {}));
  if (shadow) blob(out, p[0], 0, p[2], 1, 0.9);
};
/** horizontal look (-1 left .. 1 right on screen) from a card at (x, z) toward a world point */
const lookAt = (cam: CamInfo, x: number, z: number, p: V3) => {
  const dx = p[0] - x, dz = p[2] - z, r = cam.right;
  return Math.max(-1, Math.min(1, (dx * r.x + dz * r.z) / 0.6));
};
const pop = (d: number, k = 1.1) => (d < 0 ? 0 : d < 0.25 ? Math.sin((d / 0.25) * Math.PI * 0.5) * k : 1);
const sparkles = (out: Stage, p: V3, t: number, s = 0.16, spread = 0.3) => {
  for (let i = 0; i < 3; i++) { const u = (t * 1.2 + i * 0.33) % 1, k = Math.sin(u * Math.PI); fx1(out, `sp${Math.floor(k * 10)}`, 256, 256, (pp) => fxSparkle(pp, k), p[0] - spread + spread * i, p[1] + 0.1 * (i % 2), p[2], s, s); }
};
/** offset a world point along the camera's right vector and up */
const off = (cam: CamInfo, p: V3, r: number, up: number): V3 => [p[0] + cam.right.x * r, p[1] + up, p[2] + cam.right.z * r];
const hs = (i: number) => { const v = Math.sin(i * 91.7 + 13.1) * 43758.5453; return v - Math.floor(v); };
/** car-local point (x along the car, y up from the body origin, z across) to world */
const carP = (x: number, y: number, z: number): V3 => [CAR.x + x, CAR.lift + y, CAR.z + z];

/** the blast seen from outside: a flash star, cream poof clouds rolling out under the car and rising, spark streaks */
const blastFx = (cam: CamInfo, out: Stage, t: number, t0: number, scale = 1) => {
  const u = t - t0;
  if (u < 0) return;
  const [bx, , bz] = BLAST;
  if (u < 0.45) { const k = u / 0.45; fx1(out, `bl${Math.floor(k * 14)}`, 512, 512, (p) => fxBlast(p, k), bx + 0.4, 0.7, bz + 1.3, 3.4 * scale, 3.4 * scale); }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3, v = clamp01((u - 0.05 * (i % 3)) / 3.2);
    if (v <= 0 || v >= 1) continue;
    const r = (0.6 + 2.4 * Math.sqrt(v)) * scale, sc = (1.0 + 1.8 * v) * scale;
    fx1(out, `pf${Math.floor(v * 24)}`, 300, 300, (p) => fxPoof(p, v), bx + Math.cos(a) * r * 1.2, 0.35 + 1.6 * v * v + 0.2 * (i % 2), bz + Math.sin(a) * (0.9 + r * 0.5), sc, sc, 0, true);
  }
  if (u < 0.7) for (let i = 0; i < 10; i++) {
    const a = rad2(hs(i) * 360), v = u / 0.7, d = (0.3 + 3.2 * v) * scale * (0.7 + 0.5 * hs(i + 9));
    const x = bx + Math.cos(a) * d, y = 0.25 + 0.9 * hs(i + 3) * v * scale, z = bz + (Math.sin(a) > 0 ? 1.1 : -1.1) + Math.sin(a) * d * 0.4;
    fx1(out, "streak", 256, 64, fxStreak, x, y, z, 0.6 * scale, 0.15 * scale, -a);
  }
};
const rad2 = (d: number) => (d * Math.PI) / 180;

// ---------------- 1: the hook ----------------
const hook = (cam: CamInfo, out: Stage, t: number) => {
  const [a, b] = ENG1, duck = t < 1.4, car: V3 = [CAR.x, 1.0, CAR.z];
  const ex = duck ? "shock" : at(t, W.battery) ? "shock" : "nervous";
  standP(cam, out, 1, ENGA, a, { expr: ex, look: lookAt(cam, a[0], a[2], car), headTilt: duck ? -6 : -2, reach: duck ? [[170, 300], [430, 300]] : [[200, 560], [400, 560]] }, t);
  standP(cam, out, 2, ENGB, b, { expr: duck ? "shock" : at(t, W.under) ? "shock" : "nervous", look: lookAt(cam, b[0], b[2], car), headTilt: duck ? 5 : 2, reach: duck ? [[150, 360], [450, 360]] : [[220, 600], [380, 600]] }, t);
  blastFx(cam, out, t, BOOM_T0);
};
// ---------------- 2: under the car: heat + shrapnel ----------------
const under = (cam: CamInfo, out: Stage, t: number) => {
  const sh: V3 = [CAR.x + 0.1, SHIELD_Y - 0.02, CAR.z + 0.05];
  const u = t - REPLAY_T0;
  if (u > 0 && u < 0.35) { const k = u / 0.35; fx1(out, `bl${Math.floor(k * 14)}`, 512, 512, (p) => fxBlast(p, k), BLAST[0], -1.0, BLAST[2], 1.3, 1.3); }
  // soft poofs low under the shield
  for (let i = 0; i < 6; i++) { const v = clamp01((u - 0.08 * i) / 1.8); if (v <= 0 || v >= 1) continue; const a = (i / 6) * Math.PI * 2;
    fx1(out, `pf${Math.floor(v * 24)}`, 300, 300, (p) => fxPoof(p, v), BLAST[0] + Math.cos(a) * (0.2 + 0.9 * v) - 0.4, -1.15 + 0.8 * v, BLAST[2] + Math.sin(a) * 0.25, 0.6 + 0.5 * v, 0.6 + 0.5 * v, 0, true); }
  const dh = t - (W.degrees - 0.05);
  if (dh > 0 && t < W.shrapnel - 0.1) { const m: V3 = [cam.pos.x + (sh[0] - cam.pos.x) * 0.5, cam.pos.y + (sh[1] - cam.pos.y) * 0.5, cam.pos.z + (sh[2] - cam.pos.z) * 0.5], q = off(cam, m, 0.32, -0.1), s = pop(dh); fx1(out, "thermoHot", 160, 420, (p) => fxThermo(p, 1, true), q[0], q[1], q[2], 0.36 * s, 0.95 * s, 0.08); }
  const ds = t - (W.shrapnel - 0.05);
  if (ds > 0 && ds < 1.9) {
    for (let i = 0; i < 16; i++) {
      const t0 = 0.1 * i, v = (ds - t0) / 0.22;
      const hx = CAR.x - 0.9 + 1.5 * hs(i + 2), hz = CAR.z - 0.45 + 0.9 * hs(i + 5), hit: V3 = [hx, SHIELD_Y - 0.03, hz];
      if (v > 0 && v < 1) { const st: V3 = [BLAST[0] + (hx - BLAST[0]) * v, BLAST[1] + (hit[1] - BLAST[1]) * v, BLAST[2] + (hz - BLAST[2]) * v];
        fx1(out, "shard", 128, 128, fxShard, st[0], st[1], st[2], 0.2, 0.2, v * 9); }
      const w = ds - t0 - 0.22;
      if (w > 0 && w < 0.3) { const k = w / 0.3; fx1(out, `pw${Math.floor(k * 8)}`, 512, 512, (p) => fxPow(p, k), hx, hit[1] - 0.02, hz, 0.42, 0.42); }
    }
  }
};
// ---------------- 3: the engineers peek over the barrier ----------------
const peek = (cam: CamInfo, out: Stage, t: number) => {
  const [a, b] = ENG3, rise = (t0: number) => -0.62 + 0.62 * clamp01((t - t0) / 0.45) ** 2 * (3 - 2 * clamp01((t - t0) / 0.45));
  const car: V3 = [CAR.x, 0.8, CAR.z];
  const pa: V3 = [a[0], rise(9.75), a[2]], pb: V3 = [b[0], rise(10.05), b[2]];
  standP(cam, out, 1, ENGA, pa, { expr: at(t, W.fire) ? "nervous" : "neutral", look: lookAt(cam, a[0], a[2], car), headTilt: -4, reach: [[210, 640], [390, 640]] }, t, false);
  standP(cam, out, 2, ENGB, pb, { expr: "nervous", look: lookAt(cam, b[0], b[2], car), headTilt: 3, reach: [[200, 640], [400, 640]] }, t, false);
  const dq = t - (W.fire - 0.08);
  if (dq > 0) { const s = pop(dq); fx1(out, "q", 200, 300, fxQ, (a[0] + b[0]) / 2 - 0.05, 2.45 + 0.04 * Math.sin(dq * 6), (a[2] + b[2]) / 2 - 0.1, 0.36 * s, 0.54 * s, -0.1); }
  // a last cream wisp drifting up in front of the barrier
  for (let i = 0; i < 2; i++) { const v = clamp01(((t - 9.6) * 0.3 + i * 0.5) % 1); fx1(out, `pf${Math.floor(v * 24)}`, 300, 300, (p) => fxPoof(p, 0.4 + 0.6 * v), -1.6 + 3.0 * i, 0.6 + 1.2 * v, BARRIER.z - 1.4, 1.0, 1.0, 0, true); }
};
// ---------------- 4: dented, punched through; the cells: no fire ----------------
const dent = (cam: CamInfo, out: Stage, t: number) => {
  const dp = carP(0.105, 0.11, 0.0);
  const dd = t - (W.dented - 0.05);
  if (dd > 0 && dd < 0.5) { const s = pop(dd); fx1(out, "star", 256, 256, (p) => fxStar(p), dp[0], dp[1] - 0.06, dp[2] + 0.05, 0.28 * s, 0.28 * s, 0.2); }
  const dk = t - (W.punched - 0.05);
  if (dk > 0 && dk < 0.6) { const k = clamp01(dk / 0.4); fx1(out, `pw${Math.floor(k * 8)}`, 512, 512, (p) => fxPow(p, k), dp[0] + 0.03, dp[1] - 0.03, dp[2] + 0.02, 0.26, 0.26); }
  const dc = t - (W.cells - 0.05);
  if (dc > 0) {
    const s = pop(dc), q = carP(-0.55, -0.62, 0.15);
    fx1(out, "cell", 200, 320, fxCell, q[0], q[1] + 0.05 * Math.sin(dc * 4), q[2], 0.22 * s, 0.35 * s, 0.05);
    const dn = t - (W.no - 0.05);
    if (dn > 0) { const s2 = pop(dn); fx1(out, "check", 256, 256, fxCheck, q[0] + 0.22, q[1] + 0.22, q[2] + 0.02, 0.2 * s2, 0.2 * s2, -0.1); sparkles(out, [q[0], q[1] + 0.25, q[2]], t, 0.09, 0.14); }
  }
};
// ---------------- 5: the doors unlock, the car switches on ----------------
const doors = (cam: CamInfo, out: Stage, t: number) => {
  const on = at(t, W.switched);
  const dl = t - (W.unlocked - 0.08);
  if (dl > 0 && !on) { const s = pop(dl), q = carP(0.45, 2.0, 1.0); fx1(out, `lk${Math.round(clamp01(dl / 0.3) * 10)}`, 300, 300, (pp) => fxLock(pp, clamp01(dl / 0.3)), q[0], q[1], q[2], 0.42 * s, 0.42 * s); }
  const dp = t - (W.switched - 0.05);
  if (dp > 0) { const s = pop(dp), q = carP(1.6, 1.55, 0.3); fx1(out, "power", 256, 256, fxPower, q[0], q[1] + 0.03 * Math.sin(dp * 5), q[2], 0.45 * s, 0.45 * s);
    sparkles(out, carP(2.4, 0.95, 0.75), t, 0.2, 0.3); }
};
// ---------------- 6: sensors: a 2 mm crack in 3 s, the coolant drains ----------------
const sensors = (cam: CamInfo, out: Stage, t: number) => {
  const cp = carP(-0.5, 0.11, 0.25);
  const dc = t - (W.crack - 0.08);
  if (dc > 0 && t < W.drain) { const u = (dc * 1.3) % 1; fx1(out, `al${Math.floor(u * 16)}`, 300, 300, (p) => fxAlert(p, u), cp[0], cp[1] - 0.015, cp[2] + 0.05, 0.32, 0.32); }
  const dt = t - (W.three - 0.06);
  if (dt > 0 && t < W.drain) { const s = pop(dt), ang = Math.min(dt, 0.9) * 7, m: V3 = [cam.pos.x + (cp[0] - cam.pos.x) * 0.55, cam.pos.y + (cp[1] - cam.pos.y) * 0.55, cam.pos.z + (cp[2] - cam.pos.z) * 0.55], q = off(cam, m, 0.02, -0.14); fx1(out, `clk${Math.floor(ang * 6) % 48}`, 256, 256, (p) => fxClock(p, ang), q[0], q[1], q[2], 0.2 * s, 0.2 * s); }
  const dd = t - (W.drain - 0.08);
  if (dd > 0) {
    const vp = carP(-0.85, -0.03, 0.42);
    for (let i = 0; i < 14; i++) { const v = (dd - i * 0.12) / 0.55; if (v < 0 || v > 1) continue; const y = vp[1] - (vp[1] + 1.3) * v * v;
      fx1(out, "drop", 128, 160, fxDrop, vp[0], y, vp[2], 0.15, 0.19); }
    const pr = clamp01(dd / 1.5);
    out.fx.push({ key: "puddle", cw: 256, ch: 256, draw: (p) => p.ell(128, 128, 110, 110, "#58b8f0", 6), x: vp[0], y: -1.33, z: vp[2], w: 0.1 + 0.5 * pr, h: 0.08 + 0.35 * pr, flat: true });
  }
};
// ---------------- 7: would you drive it? ----------------
const ending = (cam: CamInfo, out: Stage, t: number) => {
  const p = ENG7, send = at(t, W.send), car: V3 = [CAR.x, 1.2, CAR.z];
  standP(cam, out, 1, ENGA, p, { expr: send ? "laugh" : at(t, W.would) ? "grin" : "smile", look: send ? 0 : lookAt(cam, p[0], p[2], car), headTilt: send ? 0 : -3,
    reach: send ? [[200, 600], [450, 420]] : [[220, 600], [380, 600]] }, t);
  const d = t - (W.would - 0.05);
  if (d > 0 && !send) { const s = pop(d), q = off(cam, [p[0], 2.45, p[2]], 0.55, 0); fx1(out, "q", 200, 300, fxQ, q[0], q[1], q[2], 0.4 * s, 0.6 * s, -0.12); }
  if (send) sparkles(out, carP(1.0, 1.75, 0.6), t, 0.22, 0.45);
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  [hook, under, peek, dent, doors, sensors, ending][id - 1](cam, out, t);
  return out;
};
export { FPS };
void INK; void rrect; void bodySide; void fxBurst;
