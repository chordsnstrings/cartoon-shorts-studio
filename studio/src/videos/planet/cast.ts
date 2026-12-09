// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxBurst, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, INK } from "./toon";
import { FPS, V3, SHOTS, W, smooth, clamp01, easeOut, at, HILL, ASTRO, REG, DP_R, DP_C, DOME, AIM, TARGET } from "./story";
import { hillY } from "./build";
import { drawSat, fxSparkle, fxGlow } from "./sat";
import { rrect, ellPts, P2 } from "./toon";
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
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; up?: THREE.Vector3; fwd?: THREE.Vector3; sun?: THREE.Vector3 };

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

// ================= the Planet short's cast =================
const STU_O: Outfit = { buttons: "none", jacket: "#2f8f9d", pants: "#34405e", boots: "#2a2020", hat: "hair", hair: "#2b2130", skin: "#e8bf98" };
const ASTRO_O: Outfit = { jacket: "#3f7f6a", pants: "#3b3f52", boots: "#5a3b2a", hat: "cap", cap: "#d9483c", skin: "#f5c9a0" };
const who = (i: number, o: Outfit) => ({ i, o, okey: JSON.stringify(o) });
const standing = (cam: CamInfo, out: Stage, i: number, o: Outfit, x: number, z: number, fo: FrontOpts, t: number, shadow = true, lift = 0, y = 0) => {
  const pl = person(cam, who(i, o), x, y + lift, z, { side: false, mirror: false }, { mode: "stand", ...fo, blink: lidAt(t, i) }, {});
  out.places.push(pl);
  if (shadow) blob(out, x, y, z, 1, lift > 0 ? 0.6 : 0.9);
  return pl;
};
const seated = (cam: CamInfo, out: Stage, i: number, o: Outfit, x: number, z: number, fo: FrontOpts, t: number, lift = 0) => {
  out.places.push(person(cam, who(i, o), x, 0.33 + lift, z, { side: false, mirror: false }, { mode: "sit", ...fo, blink: lidAt(t, i) }, {}));
};
/** world point of a canvas point (cx, cy) on an upright camera-facing card standing at (x, y, z), pulled `fwd` m toward the lens */
const onCard = (cam: CamInfo, x: number, y: number, z: number, cx: number, cy: number, fwd = 0.05, sc = 1): V3 => {
  const yaw = Math.atan2(cam.pos.x - x, cam.pos.z - z), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const dx = (cx - 300) * SU * sc, fx = Math.sin(yaw) * fwd, fz = Math.cos(yaw) * fwd;
  return [x + rx * dx + fx, y + (975 - cy) * SU * sc, z + rz * dx + fz];
};
const fx1 = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, rot = 0, soft = false) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h, rot, soft });

// ---------------- effect cards (no text anywhere) ----------------
/** a satellite in the night sky (64 x 256): bright round head at the top, a fading tail below */
const fxTrain = (p: Pen) => {
  const g = p.g, gr = g.createLinearGradient(0, 30, 0, 250);
  gr.addColorStop(0, "rgba(220,240,255,0.95)"); gr.addColorStop(1, "rgba(160,200,255,0)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(22, 32); g.lineTo(42, 32); g.lineTo(34, 250); g.lineTo(30, 250); g.fill();
  const hg = g.createRadialGradient(32, 32, 0, 32, 32, 30); hg.addColorStop(0, "rgba(255,255,255,1)"); hg.addColorStop(0.45, "rgba(255,255,255,1)"); hg.addColorStop(1, "rgba(200,225,255,0)");
  g.fillStyle = hg; g.beginPath(); g.arc(32, 32, 30, 0, 6.283); g.fill();
};
/** a soft spiral galaxy (512 x 512) */
const fxGalaxy = (p: Pen) => {
  const g = p.g;
  const core = g.createRadialGradient(256, 256, 0, 256, 256, 120); core.addColorStop(0, "rgba(255,246,220,1)"); core.addColorStop(0.3, "rgba(255,220,180,0.8)"); core.addColorStop(1, "rgba(180,150,255,0)");
  for (let arm = 0; arm < 2; arm++) for (let i = 0; i < 260; i++) {
    const u = i / 260, a = arm * Math.PI + u * 7.5, r = 18 + u * 210;
    const x = 256 + r * Math.cos(a), y = 256 + r * Math.sin(a) * 0.62, s = 26 * (1 - u) + 6;
    const gg = g.createRadialGradient(x, y, 0, x, y, s); gg.addColorStop(0, `rgba(${u < 0.5 ? "190,170,255" : "140,190,255"},${(0.22 * (1 - u * 0.6)).toFixed(2)})`); gg.addColorStop(1, "rgba(140,170,255,0)");
    g.fillStyle = gg; g.beginPath(); g.arc(x, y, s, 0, 6.283); g.fill();
  }
  g.fillStyle = core; g.beginPath(); g.arc(256, 256, 120, 0, 6.283); g.fill();
  for (let i = 0; i < 60; i++) { const a = i * 2.39, r = 30 + (i * 37) % 200; g.fillStyle = "rgba(255,255,255,0.9)"; g.beginPath(); g.arc(256 + r * Math.cos(a), 256 + r * Math.sin(a) * 0.62, 1.8, 0, 6.283); g.fill(); }
};
/** the eyepiece ring (512 x 512): black with a round hole (hard cut) and a thin dark-grey rim */
const fxEyepiece = (p: Pen) => {
  const g = p.g; g.fillStyle = "#05060a"; g.fillRect(0, 0, 512, 512);
  g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc(256, 256, 120, 0, 6.283); g.fill(); g.globalCompositeOperation = "source-over";
  g.strokeStyle = "#2a2e3a"; g.lineWidth = 6; g.beginPath(); g.arc(256, 256, 122, 0, 6.283); g.stroke();
};
/** a thought bubble with a glowing AI chip inside (512 x 512) */
const fxChipBubble = (p: Pen, t: number) => {
  p.ell(430, 478, 18, 16, "#fbfaf4", 6); p.ell(392, 418, 28, 24, "#fbfaf4", 7);
  const bub = ellPts(300, 220, 190, 165);
  p.poly(bub, "#fbfaf4", 9);
  // the chip: dark square, silver pins, glowing circuit lines + core
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const o = -54 + i * 36;
    p.stroke([[300 + o, 220 + s * 72], [300 + o, 220 + s * 100]], 10, "#b9c0cf");
    p.stroke([[300 + s * 72, 220 + o], [300 + s * 100, 220 + o]], 10, "#b9c0cf");
  }
  p.poly(rrect(222, 142, 378, 298, 16), "#2b303c", 8);
  const pulse = 0.6 + 0.4 * Math.sin(t * 9);
  const glow = `rgba(130,255,150,${pulse.toFixed(2)})`;
  for (const [a, b] of [[[240, 180], [280, 180]], [[320, 260], [360, 260]], [[240, 262], [262, 240]], [[338, 160], [360, 182]]] as P2[][]) p.stroke([a, b], 7, glow);
  p.poly(rrect(270, 190, 330, 250, 10), "#9dff8a", 0);
  p.poly(rrect(282, 202, 318, 238, 6), "#e8ffe0", 0);
};
/** sun rays fanning in from the upper right (512 x 512) */
const fxRays = (p: Pen, k: number) => {
  const g = p.g; g.globalAlpha = 0.85 * k;
  for (let i = 0; i < 6; i++) {
    const a0 = 2.35 + i * 0.16, a1 = a0 + 0.07;
    g.fillStyle = i % 2 ? "rgba(255,236,150,0.75)" : "rgba(255,220,110,0.6)";
    g.beginPath(); g.moveTo(512, 0); g.lineTo(512 + 720 * Math.cos(a0), 720 * Math.sin(a0)); g.lineTo(512 + 720 * Math.cos(a1), 720 * Math.sin(a1)); g.fill();
  }
  g.globalAlpha = 1;
};
/** the astronomers' complaint (256 x 320): a sheet with a telescope + star drawing and a few bars (no text) */
const fxPaper = (p: Pen) => {
  p.poly([[16, 12], [240, 12], [240, 308], [16, 308]], "#fbf6ea", 7);
  p.stroke([[70, 190], [168, 110]], 22, "#3a64b8"); p.stroke([[110, 160], [92, 236]], 6, "#3a3f4c"); p.stroke([[110, 160], [140, 236]], 6, "#3a3f4c");
  const st: P2[] = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 10 : 24, a = (-90 + i * 36) * Math.PI / 180; st.push([196 + r * Math.cos(a), 60 + r * Math.sin(a)]); }
  p.poly(st, "#f2c43a", 4);
  for (let i = 0; i < 3; i++) p.poly(rrect(40, 250 + i * 16, 40 + 170 - i * 40, 258 + i * 16, 4), "#9aa3b8", 0);
};
/** shrug lines (128 x 128): three short ink ticks fanning out beside a shoulder (side -1 left, +1 right) */
const fxShrug = (p: Pen, side: number) => {
  for (let i = 0; i < 3; i++) { const a = (-0.9 + i * 0.45) * side + (side < 0 ? Math.PI : 0); p.stroke([[64 + 22 * Math.cos(a), 64 + 22 * Math.sin(a)], [64 + 54 * Math.cos(a), 64 + 54 * Math.sin(a)]], 9, INK); }
};
/** a question mark bubble (192 x 256), drawn as a hook + dot, no font */
const fxQuestion = (p: Pen) => {
  p.ell(96, 110, 84, 96, "#fbfaf4", 8);
  const hook: P2[] = []; for (let k = 0; k <= 14; k++) { const a = Math.PI * 1.1 - k * (Math.PI * 1.35) / 14; hook.push([96 + 30 * Math.cos(a), 92 - 30 * Math.sin(a)]); }
  hook.push([96, 132]);
  p.stroke(hook, 15, "#3a64b8"); p.dot(96, 166, 10, "#3a64b8");
};
/** a cartoon "poof" of a few dark-grey puffs (300 x 300), for the dead satellite's last sputter */
const fxPuffBig = (p: Pen, seed: number, col = "#f4efe6", col2 = "#d9d3c8") => {
  for (let i = 0; i < 6; i++) { const a = seed + i * 1.05, r = 50 + 20 * Math.sin(i * 2.1 + seed); p.ell(150 + 62 * Math.cos(a), 156 + 40 * Math.sin(a), r, r * 0.85, i % 2 ? col : col2, 0); }
  p.ell(150, 150, 74, 64, col, 0);
};

/** the imagined Planet Nine (512 x 512): a big pale-blue dream planet with a dashed outline, a ring and a question mark */
const fxDream = (p: Pen) => {
  const g = p.g;
  const gr = g.createRadialGradient(210, 200, 20, 256, 256, 200); gr.addColorStop(0, "rgba(150,200,255,0.85)"); gr.addColorStop(1, "rgba(70,110,210,0.75)");
  g.fillStyle = gr; g.beginPath(); g.arc(256, 256, 200, 0, 6.283); g.fill();
  g.strokeStyle = "rgba(200,225,255,0.8)"; g.lineWidth = 22; g.beginPath(); g.ellipse(256, 270, 250, 54, -0.25, Math.PI * 0.05, Math.PI * 0.95); g.stroke();
  g.strokeStyle = "#f4f8ff"; g.lineWidth = 10; g.setLineDash([30, 22]); g.beginPath(); g.arc(256, 256, 204, 0, 6.283); g.stroke(); g.setLineDash([]);
  const hook: P2[] = []; for (let k = 0; k <= 14; k++) { const a = Math.PI * 1.1 - k * (Math.PI * 1.35) / 14; hook.push([256 + 52 * Math.cos(a), 222 - 52 * Math.sin(a)]); }
  hook.push([256, 292]);
  p.stroke(hook, 26, "#fbfaf4"); p.dot(256, 340, 17, "#fbfaf4");
};
/** the span bracket (1024 x 160): a white double arrow with end bars (no text) */
const fxSpan = (p: Pen) => {
  p.stroke([[60, 80], [964, 80]], 16, "#fbfaf4");
  p.poly([[30, 80], [110, 36], [110, 124]], "#fbfaf4", 6); p.poly([[994, 80], [914, 36], [914, 124]], "#fbfaf4", 6);
};
/** the eyepiece cross-hairs (512 x 512): a thick dashed green ring + four bold ticks, inside the eyepiece hole */
const fxReticle = (p: Pen, k: number) => {
  const g = p.g; g.globalAlpha = 0.9;
  g.strokeStyle = k > 0 ? "#ffd84a" : "#7ff0a0"; g.lineWidth = 10; g.setLineDash([22, 14]); g.beginPath(); g.arc(256, 256, 42, 0, 6.283); g.stroke(); g.setLineDash([]);
  g.lineWidth = 9; g.lineCap = "round";
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.beginPath(); g.moveTo(256 + dx * 62, 256 + dy * 62); g.lineTo(256 + dx * 100, 256 + dy * 100); g.stroke(); }
  g.globalAlpha = 1;
};
/** a ping ring (256 x 256): one bold yellow ring */
const fxPing = (p: Pen, a: number) => { const g = p.g; g.globalAlpha = a; g.strokeStyle = "#ffd84a"; g.lineWidth = 16; g.beginPath(); g.arc(128, 128, 110, 0, 6.283); g.stroke(); g.globalAlpha = 1; };
const popOf = (dd: number) => (dd < 0 ? 0 : dd < 0.15 ? 0.5 + 3.3 * dd : 1 + 0.08 * Math.exp(-dd * 7) * Math.sin(dd * 26));

// ---------------- places ----------------
const space = (cam: CamInfo, out: Stage, id: number, t: number) => {
  const c = DP_C, R = DP_R;
  if (id === 3) {
    const tp = W.nine2 - 2 / FPS; // the dream pops on "Nine"
    if (t < tp) fx1(out, "dream", 512, 512, fxDream, c[0] + 0.25, c[1] + 0.35, c[2] + 3.2, 5.4 + 0.1 * Math.sin(t * 3), 5.4 + 0.1 * Math.sin(t * 3), 0.05 * Math.sin(t * 2));
    else if (t < tp + 0.55) {
      const u = (t - tp) / 0.55, a = (1 - u).toFixed(1);
      void a;
      for (let i = 0; i < 12; i++) { const an = i * 0.5236 + 0.2, d = 1.0 + 3.6 * easeOut(u), kk = (i + Math.floor(t * 12)) % 5, sz = 1.1 * (1 - u * 0.6);
        fx1(out, `spk|${kk}`, 128, 128, (p) => fxSparkle(p, kk), c[0] + 0.25 + d * Math.cos(an), c[1] + 0.35 + d * Math.sin(an), c[2] + 3.3, sz, sz); }
    }
    if (at(t, W.dwarf)) for (let i = 0; i < 4; i++) { // sparkles round the dwarf planet
      const kk = Math.floor(t * 12 + i) % 5, an = i * 1.57 + 0.6 + 0.2 * Math.sin(t);
      const k = Math.min(1, (t - W.dwarf + 0.07) / 0.15);
      fx1(out, `spk|${kk}`, 128, 128, (p) => fxSparkle(p, kk), c[0] + (R + 0.45) * Math.cos(an), c[1] + (R + 0.45) * Math.sin(an), c[2] + 0.5, 0.5 * k, 0.5 * k);
    }
  }
  if (id === 8) {
    const dd = t - (W.eight - 2 / FPS), k = popOf(dd);
    if (k > 0) {
      fx1(out, "span", 1024, 160, fxSpan, c[0], c[1] - R - 0.5, c[2] + 0.6, 2 * R * 1.08 * k, 0.32 * k);
      for (let i = 0; i < 2; i++) { const kk = Math.floor(t * 12 + i * 2) % 5; fx1(out, `spk|${kk}`, 128, 128, (p) => fxSparkle(p, kk), c[0] + (i ? 1 : -1) * (R + 0.2), c[1] - R - 0.5, c[2] + 0.7, 0.45 * Math.min(1, k), 0.45 * Math.min(1, k)); }
    }
  }
};
const hill = (cam: CamInfo, out: Stage, id: number, t: number) => {
  if (id === 6) { // a soft gold star twinkles where the telescope points
    const p: V3 = [DOME[0] + AIM[0] * 120, 3.6 + AIM[1] * 120, DOME[2] + AIM[2] * 120];
    const s = 3.2 + 0.6 * Math.sin(t * 7);
    fx1(out, "tgt", 256, 256, (pp) => fxGlow(pp, "rgba(255,226,140,1)"), p[0], p[1], p[2], s, s, 0, true);
    const pr = ((t - 18.2) * 1.2) % 1;
    fx1(out, `ping|${Math.round((1 - pr) * 10)}`, 256, 256, (pp) => fxPing(pp, 1 - pr), p[0], p[1], p[2], 5 + 14 * pr, 5 + 14 * pr, 0, true);
    void ASTRO_O; void ASTRO;
    return;
  }
  if (id === 7 && cam.fwd && cam.up) { // the eyepiece view
    const u = smooth((t - 19.75) / ((W.right + 0.25) - 19.75));
    const dx = 5.6 * (1 - u), dy = -3.6 * (1 - u) + 0.5 * Math.sin(u * Math.PI);
    const ctr = cam.pos.clone().addScaledVector(cam.fwd, 50);
    const p = ctr.clone().addScaledVector(cam.right, dx).addScaledVector(cam.up, dy);
    fx1(out, "tdot", 256, 256, (pp) => fxGlow(pp, "rgba(255,236,170,1)"), p.x, p.y, p.z, 1.5, 1.5, 0, true);
    const hit = at(t, W.said);
    const e = cam.pos.clone().addScaledVector(cam.fwd, 0.6);
    const r = cam.pos.clone().addScaledVector(cam.fwd, 0.59);
    if (hit) { const dd = t - (W.said - 2 / FPS), pr = Math.min(1, dd / 0.5); fx1(out, `ping|${Math.round((1 - pr) * 10)}`, 256, 256, (pp) => fxPing(pp, 1 - pr), ctr.x, ctr.y, ctr.z, 3 + 7 * pr, 3 + 7 * pr, 0, true); }
    void TARGET;
    fx1(out, `ret|${hit ? 1 : 0}`, 512, 512, (pp) => fxReticle(pp, hit ? 1 : 0), r.x, r.y, r.z, 0.36, 0.36, 0, false);
    fx1(out, "eyepiece", 512, 512, fxEyepiece, e.x, e.y, e.z, 0.36, 0.36);
  }
};
const ctrl = (cam: CamInfo, out: Stage, id: number, t: number) => {
  const R = REG;
  if (id === 2 || id === 5) return; // inserts: the camera sits where the student is
  if (id === 1) { // the hook: he jumps out of his chair, arms up
    const hop = Math.max(0, 0.09 * Math.sin(t * 7.5)) * (t < 2.4 ? 1 : 0);
    seated(cam, out, 70, STU_O, R[0], R[2], { expr: t < 1.2 ? "shock" : "grin", look: 0, headTilt: 5 * Math.sin(t * 4), reach: [[125, 610], [475, 610]] }, t, hop);
  } else if (id === 4) { // leaning in, curious; grins when the AI shows its wrench
    const built = at(t, W.built);
    seated(cam, out, 70, STU_O, R[0], R[2], { expr: built ? "grin" : "smile", look: built ? 0 : -0.4, headTilt: built ? 0 : -6, reach: [[230, 745], [370, 745]] }, t);
  } else if (id === 9) { // deadpan; a sideways glance on "remember", an innocent whistle face on "server"
    const glance = at(t, W.remember) && !at(t, W.other);
    seated(cam, out, 70, STU_O, R[0], R[2], { expr: at(t, W.server) ? "whistle" : "neutral", look: glance ? 0.6 : 0, headTilt: glance ? 4 : 0 }, t);
  } else { // the end: points up at the dwarf planet on the screen, then grins at us
    const point = at(t, W.would) && !at(t, W.send);
    seated(cam, out, 70, STU_O, R[0], R[2], { expr: at(t, W.send) ? "grin" : "smile", look: 0, reach: point ? [[95, 570], null] : [null, null] }, t);
  }
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  if (s.place === "space") space(cam, out, id, t);
  else if (s.place === "hill") hill(cam, out, id, t);
  else ctrl(cam, out, id, t);
  void fxBurst; void viewOf; void vOf; void hh; void LIGHTS; void NOINK; void bodySide; void FPS; void clamp01; void easeOut; void fxGlow; void INK; void onCard; void hillY;
  void fxTrain; void fxGalaxy; void fxChipBubble; void fxRays; void fxPaper; void fxShrug; void fxQuestion; void standing; void drawSat; void HILL; void rrect; void ellPts;
  return out;
};
export { FPS };
