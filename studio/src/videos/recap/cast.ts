// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, INK, rrect } from "./toon";
import { FPS, SHOTS, W, smooth, clamp01, at, heroAt, BARISTA, TABLES, V3, WATCH, faceAt } from "./story";
let HERO: V3 = heroAt(1);
import { fxSparkle, fxShake } from "./robot";
import { fxSweat, fxHeart } from "./duo_fx";
import { fxRings, fxZig, fxPlane } from "./emma_fx";
import { fxSpeech, fxWatch, fxRecap, fxBulb, fxBell, fxArmWatch, Icon } from "./recap_fx";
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

// ================= the recap short's cast =================
const who = (i: number, o: Outfit) => ({ i, o, okey: JSON.stringify(o) });
const HERO_O: Outfit = { jacket: "#2f8f8a", pants: "#3b3f52", boots: "#2b2630", hat: "hair", hair: "#2a2020", skin: "#e8b48c" };
const BARISTA_O: Outfit = { jacket: "#3f6f62", pants: "#2f3340", boots: "#2b2630", hat: "cap", cap: "#c98a4a", skin: "#c99067" };
const CUST: Record<number, Outfit> = {
  2: { jacket: "#ff8a3d", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#5a3b2a", skin: "#f5c9a0" },
  3: { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#2b2630", hat: "hair", hair: "#e0b050", skin: "#ffe2c2", dress: "#7b5ac9" },
  4: { jacket: "#e8483c", pants: "#2f3340", boots: "#2b2630", hat: "hair", hair: "#2a2020", skin: "#8d5a3b" },
  5: { jacket: "#ffd166", pants: "#3b5b9a", boots: "#2b2630", hat: "hair", hair: "#8a4a2a", skin: "#ecd0b6" },
  6: { jacket: "#5aa9ff", pants: "#3b3f52", boots: "#2b2630", hat: "hair", hair: "#3a2a20", skin: "#c99067" },
};
const fx1 = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, rot = 0, soft = false) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h, rot, soft });
/** world point of a canvas point (cx, cy) on a camera-facing card of scale s standing at (x, y, z), nudged toward the camera */
export const onCard = (cam: { x: number; z: number }, x: number, y: number, z: number, cx: number, cy: number, s = 1, fwd = 0.06): [number, number, number] => {
  const dx = cam.x - x, dz = cam.z - z, n = Math.hypot(dx, dz) || 1, rx = dz / n, rz = -dx / n;
  const u = (cx - 300) * SU * s, v = (975 - cy) * SU * s;
  return [x + rx * u + (dx / n) * fwd, y + v, z + rz * u + (dz / n) * fwd];
};
const pop = (d: number, k = 1.15) => (d < 0 ? 0 : d < 0.22 ? Math.sin((d / 0.22) * Math.PI * 0.5) * k : 1);
const q2 = (v: number, n = 24) => Math.round(v * n) / n;
const sweat = (out: Stage, t: number, x: number, y: number, z: number, t0 = 0, s = 1) => {
  const u = ((t - t0) * 1.3) % 1;
  fx1(out, "sweat", 128, 160, fxSweat, x, y - 0.25 * u, z, 0.09 * s, 0.11 * s);
};
const shake = (out: Stage, t: number, x: number, y: number, z: number, s = 0.8) => {
  const k = Math.floor(t * 15) % 3;
  fx1(out, `sh${k}`, 256, 256, fxShake, x, y, z, s, s, k * 0.4 - 0.4);
};
const head = (cam: CamInfo, p: V3, s = 1) => onCard(cam.pos, p[0], p[1], p[2], 300, p[1] > 0.1 ? 230 + 266 : 230, s, 0.1);
const lerp3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];

// ---- the hero: the watch is on his RIGHT wrist (screen right); WR = wrist raised at chest height, WD = arm down ----
const WR: [number, number] = [430, 500], WD: [number, number] = [372, 610];
type HeroOpts = FrontOpts & { wrist?: "up" | "down" | "hide"; wmode?: "off" | "on" | "listen" | "recap"; wsc?: number };
const hero = (cam: CamInfo, out: Stage, t: number, o: HeroOpts, swaps: number[] = []) => {
  const wr = o.wrist ?? "up", hand: [number, number] = wr === "up" ? WR : wr === "hide" ? [300, 560] : WD;
  const reach: [[number, number] | null, [number, number] | null] = o.reach ?? [[228, 600], hand];
  out.places.push(person(cam, who(1, HERO_O), HERO[0], 0, HERO[2], { side: false, mirror: false }, { mode: "stand", ...o, reach, blink: lidAt(t, 1, swaps) }, {}));
  blob(out, HERO[0], 0, HERO[2], 1, 0.9);
  if (wr === "hide") return HERO;
  // the watch card sits a little up the forearm from the hand
  const r = reach[1]!, wx = r[0] - 14, wy = r[1] + 22, p = onCard(cam.pos, HERO[0], 0, HERO[2], wx, wy, 1, 0.09);
  const m = o.wmode ?? "on", k = q2((t * 1.5) % 1, 12);
  fx1(out, `watch${m}${m === "listen" || m === "recap" ? k : ""}`, 160, 200, (pp) => fxWatch(pp, m, k), p[0], p[1], p[2], 0.085 * (o.wsc ?? 1), 0.106 * (o.wsc ?? 1));
  return p as V3;
};
/** the hero's watch point (where bubbles fly into) */
const watchPt = (cam: CamInfo, up = true): V3 => { const r = up ? WR : WD; return onCard(cam.pos, HERO[0], 0, HERO[2], r[0] - 14, r[1] + 22, 1, 0.12) as V3; };
const barista = (cam: CamInfo, out: Stage, t: number, fo: FrontOpts) =>
  out.places.push(person(cam, who(7, BARISTA_O), BARISTA[0], 0, BARISTA[2], { side: false, mirror: false }, { mode: "stand", ...fo, blink: lidAt(t, 7) }, {}));
/** everyone seated at this shot's tables; fo(i) = options per customer index */
const customers = (cam: CamInfo, out: Stage, id: number, t: number, fo: (i: number, k: number) => FrontOpts) => {
  for (const tb of TABLES[id] ?? []) tb.seats.forEach((s, k) => {
    out.places.push(person(cam, who(s.who, CUST[s.who]), s.p[0], s.p[1], s.p[2], { side: false, mirror: false }, { mode: "sit", ...fo(s.who, k), blink: lidAt(t, s.who) }, {}));
  });
};
const seatOf = (id: number, w: number): V3 | null => { for (const tb of TABLES[id] ?? []) for (const s of tb.seats) if (s.who === w) return s.p; return null; };
/** chatter: talk / smile alternating per person */
const chat = (t: number, i: number, k: number): FrontOpts => {
  const ph = Math.floor(t * 2.2 + i * 0.7) % 4, talking = (Math.floor(t * 1.3 + i) % 2) === 0;
  return { expr: talking ? (ph % 2 ? "talk" : "smile") : ph === 3 ? "laugh" : "smile", look: k ? -0.5 : 0.5, headTilt: talking ? 4 * Math.sin(t * 5 + i) : -3 };
};
const ICONS: Record<number, Icon[]> = { 2: ["plane", "palm"], 3: ["plane"], 4: ["dog"], 5: ["cake"], 6: ["note"], 7: ["cup"] };
/** a speech bubble that leaves a speaker's head and flies (arcing up) into the watch; u 0..1 */
const flyBubble = (out: Stage, key: string, icons: Icon[], from: V3, to: V3, u: number, s = 0.3, side = 1) => {
  if (u < 0 || u > 1) return;
  const g = smooth(clamp01((u - 0.25) / 0.75)), p = lerp3(from, to, g), lift = 0.35 * Math.sin(Math.PI * g);
  const sc = u < 0.25 ? pop(u * 0.9, 1.1) : 1 - 0.8 * g;
  if (u > 0.3) for (let i = 1; i <= 3; i++) { const g2 = smooth(clamp01((u - 0.05 * i - 0.25) / 0.75)), p2 = lerp3(from, to, g2), l2 = 0.35 * Math.sin(Math.PI * g2);
    fx1(out, "trail", 64, 64, (pp) => pp.ell(32, 32, 24, 24, "#ffffff", 6), p2[0], p2[1] + l2, p2[2], 0.035 * (1 - 0.2 * i), 0.035 * (1 - 0.2 * i)); }
  fx1(out, `sp${key}`, 320, 256, (pp) => fxSpeech(pp, icons, side), p[0], p[1] + lift, p[2], s * sc, s * 0.8 * sc);
};
const rings = (out: Stage, t: number, p: V3, s = 0.3) => {
  for (const side of [-1, 1]) { const k = q2((t * 2.5) % 1, 6); fx1(out, `ring${k}`, 256, 256, (pp) => fxRings(pp, k), p[0], p[1], p[2], s, s, side < 0 ? Math.PI : 0); }
};
const sparkles = (out: Stage, t: number, p: V3, r = 0.12, n = 4) => {
  for (let j = 0; j < n; j++) {
    const u = (t * 1.4 + j / n) % 1, kk = Math.sin(u * Math.PI), a = j * 2.1 + t;
    fx1(out, `gs${Math.floor(kk * 10)}`, 256, 256, (pp) => fxSparkle(pp, kk), p[0] + r * Math.cos(a), p[1] + r * Math.sin(a) * 0.8, p[2], 0.08, 0.08);
  }
};
/** the recap notification card popping above the wrist */
const recapCard = (out: Stage, t: number, t0: number, p: V3, rows: Icon[][], hi = -1, s = 0.34, dx = 0) => {
  if (!at(t, t0)) return;
  const k = pop(t - t0 + 0.04, 1.12), n = Math.min(rows.length, 1 + Math.floor((t - t0) * 4));
  fx1(out, `rc${n}${hi}${rows.map((r) => r.join("")).join("_")}`, 360, 420, (pp) => fxRecap(pp, rows.slice(0, n), hi), p[0] + dx, p[1] + 0.26 + 0.01 * Math.sin(t * 3), p[2], s * k * 0.857, s * k);
};

// ---------------- 1: hook ----------------
const hook = (cam: CamInfo, out: Stage, t: number) => {
  hero(cam, out, t, { expr: "shock", look: 0.35, headTilt: -6 + 2.5 * Math.sin(t * 9), wrist: "up", wmode: "recap", wsc: 1.55 }, [W.watch]);
  barista(cam, out, t, { expr: Math.floor(t * 3) % 2 ? "talk" : "smile", look: -0.5 });
  customers(cam, out, 1, t, (i, k) => chat(t, i, k));
  const to = watchPt(cam);
  let j = 0;
  for (const tb of TABLES[1]) for (const s of tb.seats) {
    const from = head(cam, s.p, 1), [x0] = from;
    for (let r = 0; r < 2; r++) { const u = ((t + 0.25 + j * 0.37 + r * 0.9) / 1.8) % 1; flyBubble(out, `${s.who}${r}${q2(u, 30)}`, ICONS[s.who] ?? ["dots"], [x0, from[1] + 0.3, from[2]], to, u, 0.4, j % 2 ? 1 : -1); }
    j++;
  }
  { const b = head(cam, BARISTA, 1), u = ((t + 0.6) / 1.8) % 1; flyBubble(out, `b${q2(u, 30)}`, ["cup"], [b[0], b[1] + 0.3, b[2]], to, u, 0.36); }
  sparkles(out, t, to, 0.11);
  const [hx, hy, hz] = head(cam, HERO);
  if (at(t, W.whole)) { shake(out, t, hx, hy + 0.36, hz, 0.6); sweat(out, t, hx - 0.25, hy + 0.06, hz, W.whole); }
};
// ---------------- 2: insert (the 3D watch; just sparkles) ----------------
const insert = (cam: CamInfo, out: Stage, t: number) => {
  const fa = faceAt(t), bob = 0.004 * Math.sin(t * 2.2);
  fx1(out, `arm${fa.mode}${Math.round(fa.k * 40)}${fa.n}`, 1000, 640, (p) => fxArmWatch(p, fa.mode, fa.k, fa.n), WATCH[0] + 0.055 * cam.right.x, WATCH[1] + bob, WATCH[2] + 0.055 * cam.right.z, 0.5, 0.32, -0.06);
  if (at(t, W.siri)) sparkles(out, t, [WATCH[0] - 0.015, WATCH[1] + 0.03, WATCH[2] + 0.02], 0.11, 5);
  void cam;
};
// ---------------- 3: the high wide ----------------
const listen = (cam: CamInfo, out: Stage, t: number) => {
  const sums = at(t, W.sums);
  hero(cam, out, t, { expr: sums ? "relief_open" : at(t, W.quietly) ? "nervous" : "smile", look: 0.3, headTilt: 3, wrist: "up", wmode: sums ? "recap" : at(t, W.on) ? "listen" : "on" }, [W.sums]);
  barista(cam, out, t, { expr: "smile", look: -0.4 });
  customers(cam, out, 3, t, (i, k) => chat(t, i, k));
  const to = watchPt(cam);
  if (at(t, W.on) && !sums) rings(out, t, to, 0.16 + 0.08 * clamp01((t - W.on) / 1.5));
  // everyone's chatter as small bubbles over their heads, then pulled into the watch on "sums up"
  let j = 0;
  for (const tb of TABLES[3]) for (const s of tb.seats) {
    const from = head(cam, s.p, 1), base: V3 = [from[0], from[1] + 0.3, from[2]];
    if (!sums) { if (at(t, W.switch + 0.25 * j)) { const k = pop(t - W.switch - 0.25 * j, 1.1); fx1(out, `spd${s.who}`, 320, 256, (pp) => fxSpeech(pp, ICONS[s.who] ?? ["dots"], j % 2 ? 1 : -1), base[0], base[1] + 0.02 * Math.sin(t * 4 + j), base[2], 0.36 * k, 0.29 * k); } }
    else flyBubble(out, `w${s.who}${q2(clamp01(0.25 + (t - W.sums - 0.08 * j) / 0.9), 30)}`, ICONS[s.who] ?? ["dots"], base, to, 0.25 + (t - W.sums - 0.08 * j) / 0.9, 0.36, j % 2 ? 1 : -1);
    j++;
  }
  if (at(t, W.talk)) { recapCard(out, t, W.talk, to, [["plane", "palm"], ["dog"], ["cake"]], -1, 0.42, -0.12); sparkles(out, t, [to[0] - 0.12, to[1] + 0.3, to[2]], 0.2); }
};
// ---------------- 4: at the counter with the barista ----------------
const counter = (cam: CamInfo, out: Stage, t: number) => {
  const sum = at(t, W.summed);
  hero(cam, out, t, { expr: at(t, W.barista) ? "grin" : Math.floor(t * 3) % 2 ? "talk" : "smile", look: 0.6, headTilt: 3, wrist: sum ? "up" : "down", wmode: sum ? "recap" : "on" }, [W.summed]);
  barista(cam, out, t, { expr: Math.floor(t * 2.6) % 2 ? "talk" : "smile", look: -0.6, headTilt: -3 });
  const b = head(cam, BARISTA, 1), h = head(cam, HERO, 1), mid: V3 = lerp3(b, h, 0.5);
  if (at(t, W.chat) && t < W.barista + 0.2) { const k = pop(t - W.chat, 1.1); fx1(out, "spCup", 320, 256, (pp) => fxSpeech(pp, ["cup"], -1), mid[0], mid[1] + 0.38, mid[2], 0.34 * k, 0.27 * k); }
  if (sum && t < W.chat) { const k = pop(t - W.summed, 1.1); fx1(out, "spDots", 320, 256, (pp) => fxSpeech(pp, ["dots"], 1), mid[0], mid[1] + 0.38, mid[2], 0.3 * k, 0.24 * k); }
  const to = watchPt(cam, true);
  if (at(t, W.barista + 0.2)) flyBubble(out, `cup${q2(clamp01(0.25 + (t - W.barista - 0.2) / 0.8), 30)}`, ["cup"], [mid[0], mid[1] + 0.38, mid[2]], to, 0.25 + (t - W.barista - 0.2) / 0.8, 0.34, -1);
  if (at(t, W.barista + 0.7)) recapCard(out, t, W.barista + 0.7, to, [["cup"]], 0, 0.3, -0.06);
};
// ---------------- 5: a table's holiday plans zip off ----------------
const holiday = (cam: CamInfo, out: Stage, t: number) => {
  customers(cam, out, 5, t, (i, k) => (at(t, W.holiday) ? { expr: k ? "laugh" : "talk", look: k ? -0.6 : 0.6, headTilt: k ? 5 : -4 } : chat(t, i, k)));
  const a = seatOf(5, 2)!, b = seatOf(5, 3)!, ha = head(cam, a, 1), hb = head(cam, b, 1), mid = lerp3(ha, hb, 0.5);
  const base: V3 = [mid[0], mid[1] + 0.4, mid[2]];
  if (at(t, W.other) && t < 18.3) { const k = pop(t - W.other, 1.12); fx1(out, "spHol", 320, 256, (pp) => fxSpeech(pp, ["plane", "palm"], 1), base[0], base[1] + 0.015 * Math.sin(t * 5), base[2], 0.5 * k, 0.4 * k); }
  if (at(t, 18.3)) { // zips off to screen right (toward him)
    const u = clamp01((t - 18.3) / 0.4), r = cam.right;
    fx1(out, "spHol", 320, 256, (pp) => fxSpeech(pp, ["plane", "palm"], 1), base[0] + r.x * 1.4 * u * u, base[1] + 0.1 * u, base[2] + r.z * 1.4 * u * u, 0.5 * (1 - 0.5 * u), 0.4 * (1 - 0.5 * u));
  }
};
// ---------------- 6: no light, no beep, nobody knows ----------------
const nolight = (cam: CamInfo, out: Stage, t: number) => {
  hero(cam, out, t, { expr: "nervous", look: at(t, W.nobody) ? -0.6 : 0.3, headTilt: at(t, W.nobody) ? -4 : 0, wrist: "up", wmode: "off" }, [W.nobody]);
  barista(cam, out, t, { expr: "smile", look: -0.4 });
  customers(cam, out, 6, t, (i, k) => (at(t, W.nobody) ? { expr: Math.floor(t * 3 + i) % 2 ? "laugh" : "talk", look: k ? -0.5 : 0.5, headTilt: 5 * Math.sin(t * 6 + i) } : chat(t, i, k)));
  const [hx, hy, hz] = head(cam, HERO);
  if (at(t, W.light) && t < W.no2 - 0.05) { const k = pop(t - W.light, 1.12); fx1(out, "bulbOff", 256, 256, (pp) => fxBulb(pp, false), hx, hy + 0.47, hz, 0.3 * k, 0.3 * k); }
  if (at(t, W.beep) && t < W.nobody - 0.05) { const k = pop(t - W.beep, 1.12); fx1(out, "bellOff", 256, 256, fxBell, hx, hy + 0.47, hz, 0.3 * k, 0.3 * k); }
  sweat(out, t, hx + 0.24, hy + 0.06, hz, 18.8);
  let jj = 0;
  for (const tb of TABLES[6]) for (const s of tb.seats) { const hd = head(cam, s.p, 1), on = Math.floor(t * 1.2 + jj * 0.6) % 2 === 0;
    if (on) fx1(out, `spn${s.who}`, 320, 256, (pp) => fxSpeech(pp, [jj % 2 ? "dots" : (ICONS[s.who] ?? ["dots"])[0]], jj % 2 ? 1 : -1), hd[0], hd[1] + 0.32, hd[2], 0.26, 0.21); jj++; }
};
// ---------------- 7: the advice: everyone turns and stares ----------------
const advice = (cam: CamInfo, out: Stage, t: number) => {
  const stare = at(t, W.be);
  hero(cam, out, t, { expr: stare ? "nervous" : "neutral", look: 0, headTilt: stare ? -3 : 0, wrist: stare ? "hide" : "down", wmode: "off", ...(stare ? { reach: [[262, 600], [338, 600]] } : {}) }, [W.be]);
  customers(cam, out, 7, t, (i, k) => (stare ? { expr: "neutral", look: k ? -0.9 : 0.9, headTilt: k ? -4 : 4 } : chat(t, i, k)));
  const [hx, hy, hz] = head(cam, HERO);
  if (at(t, W.mindful)) sweat(out, t, hx - 0.24, hy + 0.06, hz, W.mindful);
};
// ---------------- 8: would you wear one? the loudest friend ----------------
const ending = (cam: CamInfo, out: Stage, t: number) => {
  const loud = at(t, W.loudest), sd = at(t, W.send);
  hero(cam, out, t, { expr: loud ? "shock" : sd ? "grin" : "smile", look: loud ? 0.6 : 0, headTilt: loud ? -5 : 4, wrist: "up", wmode: loud ? (Math.floor(t * 10) % 2 ? "recap" : "listen") : "on", wsc: loud ? 1.3 : 1 }, [W.send, W.loudest]);
  barista(cam, out, t, { expr: loud ? "shock" : "smile", look: -0.5 });
  customers(cam, out, 8, t, (i, k) => (i === 4 && loud ? { expr: "cackle", look: -0.3, headTilt: 7 * Math.sin(t * 10), reach: [[150, 470], [450, 470]] } : chat(t, i, k)));
  const to = watchPt(cam), lf = seatOf(8, 4)!, hl = head(cam, lf, 1), mouth: V3 = [hl[0], hl[1] - 0.1, hl[2]];
  if (loud) {
    const r = cam.right, dx = (to[0] - mouth[0]) * r.x + (to[2] - mouth[2]) * r.z, dy = to[1] - mouth[1], rot = Math.atan2(dy, dx);
    for (const [i, u] of [[0, 0.45], [1, 0.72]] as [number, number][]) {
      const j = (Math.floor(t * 12) + i) % 4, m = lerp3(mouth, to, u);
      fx1(out, `zig${j}`, 256, 256, (p) => fxZig(p, j), m[0], m[1], m[2], 0.2, 0.2, rot);
    }
    sparkles(out, t, to, 0.07, 4);
    shake(out, t, to[0], to[1] + 0.06, to[2], 0.26);
    const [hx, hy, hz] = head(cam, HERO); sweat(out, t, hx - 0.25, hy + 0.06, hz, W.loudest);
  } else if (sd) {
    const k = pop(t - W.send, 1.15), m = clamp01((t - W.send - 0.2) / 1.0), [hx, hy, hz] = head(cam, HERO), r = cam.right;
    fx1(out, "plane", 256, 256, fxPlane, hx - r.x * (0.35 - 0.3 * m), hy + 0.4 + 0.15 * m, hz - r.z * (0.35 - 0.3 * m), 0.3 * k, 0.3 * k, 0.4);
  }
  if (!loud) for (let j = 0; j < 2; j++) {
    const u = (t * 0.7 + j / 2) % 1, kk = Math.sin(Math.min(1, u * 3) * Math.PI * 0.5) * (1 - Math.max(0, u - 0.8) * 5);
    fx1(out, "heart", 256, 256, (p) => fxHeart(p), hl[0] + 0.12 * (j ? 1 : -1), hl[1] + 0.35 + 0.3 * u, hl[2], 0.11 * kk, 0.11 * kk, 0.2 * Math.sin(t * 3 + j));
  }
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  HERO = heroAt(id);
  findSun(cam, SUN);
  [hook, insert, listen, counter, holiday, nolight, advice, ending][id - 1](cam, out, t);
  return out;
};
export { FPS, smooth };
void fxBurst; void rrect; void INK; void smooth; void bodySide;
