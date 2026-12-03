// The places of the outage short (phone store + back office); helpers from the floppy-disk short, built from boxes, cylinders and painted Canvas2D textures (two-tone lit, inked by
// the world ink pass): airport, control room, US flight map, highway.
// Static geometry is merged per material; moving parts (planes, truck, screens, the floppy) live in world.ts.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, jit, grassHD, rep, water, facadeHD, roofHD, cloudHD } from "./paint";
import { twoTone } from "./shade";
import { ROOM, COUNTER } from "./story";

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const mats = new Map<string, THREE.Material>();
export const lam = (key: string, make: () => THREE.MeshLambertMaterialParameters) => {
  let m = mats.get(key);
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial(make())); mats.set(key, m); }
  return m as THREE.MeshLambertMaterial;
};
/** emissive / unlit surfaces (lantern glow, windows, screens): values > 1 bloom */
export const glow = (key: string, col: THREE.ColorRepresentation, k = 1, map?: THREE.Texture) => {
  let m = mats.get(key);
  if (!m) { m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), map: map ?? null }); mats.set(key, m); }
  return m;
};

const f32 = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
  return new THREE.Float32BufferAttribute(out, a.itemSize);
};
export const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, u1 = 1, v1 = 1, u0 = 0, v0 = 0) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  return g;
};
/** axis box; texture tiled every `tile` metres (0 = one image per face) */
export const boxGeo = (min: THREE.Vector3, max: THREE.Vector3, tile = 0, bottom = false) => {
  const [x0, y0, z0] = [min.x, min.y, min.z], [x1, y1, z1] = [max.x, max.y, max.z];
  const t = (a: number) => (tile ? a / tile : 1);
  const w = x1 - x0, h = y1 - y0, d = z1 - z0;
  const faces = [
    quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), t(w), t(h)),
    quad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), t(w), t(h)),
    quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), t(d), t(h)),
    quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), t(d), t(h)),
    quad(V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0), t(w), t(d)),
  ];
  if (bottom) faces.push(quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1), t(w), t(d)));
  return mergeGeometries(faces, false);
};
const B = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tile = 0, bottom = false) => boxGeo(V(x0, y0, z0), V(x1, y1, z1), tile, bottom);
const T = (x: number, y: number, z: number, ry = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(1, 1, 1));
/** quad facing +y at height y */
const floorQ = (x0: number, x1: number, z0: number, z1: number, y: number, tile: number) => quad(V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), (x1 - x0) / tile, (z1 - z0) / tile);
/** wall quad facing +z (or -z with flip) */
const wallZ = (x0: number, x1: number, y0: number, y1: number, z: number, tile: number, flip = false) =>
  flip ? quad(V(x1, y0, z), V(x0, y0, z), V(x0, y1, z), V(x1, y1, z), (x1 - x0) / tile, (y1 - y0) / tile) : quad(V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z), (x1 - x0) / tile, (y1 - y0) / tile);
/** wall quad facing +x (or -x with flip) */
const wallX = (z0: number, z1: number, y0: number, y1: number, x: number, tile: number, flip = false) =>
  flip ? quad(V(x, y0, z0), V(x, y0, z1), V(x, y1, z1), V(x, y1, z0), (z1 - z0) / tile, (y1 - y0) / tile) : quad(V(x, y0, z1), V(x, y0, z0), V(x, y1, z0), V(x, y1, z1), (z1 - z0) / tile, (y1 - y0) / tile);

/** merged static meshes per material; cast = shadow casters (walls and ceilings never cast: the key would black out the room) */
export class Batch {
  private g = new Map<THREE.Material, { list: THREE.BufferGeometry[]; cast: boolean }>();
  add(geo: THREE.BufferGeometry, mat: THREE.Material, m?: THREE.Matrix4, cast = true) {
    const src = geo.index ? geo.toNonIndexed() : geo;
    const x = new THREE.BufferGeometry();
    x.setAttribute("position", f32(src.attributes.position));
    if (src.attributes.normal) x.setAttribute("normal", f32(src.attributes.normal)); else x.computeVertexNormals();
    x.setAttribute("uv", src.attributes.uv ? f32(src.attributes.uv) : new THREE.Float32BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2));
    if (m) x.applyMatrix4(m);
    const e = this.g.get(mat);
    if (e) { e.list.push(x); e.cast = e.cast || cast; } else this.g.set(mat, { list: [x], cast });
  }
  build(parent: THREE.Object3D) {
    for (const [mat, e] of this.g) {
      const mesh = new THREE.Mesh(mergeGeometries(e.list, false), mat);
      mesh.castShadow = e.cast; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
      parent.add(mesh);
    }
    this.g.clear();
  }
}

// ---------------- painted textures ----------------
const seam = "rgba(38,24,30,0.85)";
const tiles = (key: string, base: string, n = 4, line = seam) => ctex(key, 512, 512, (g, r) => {
  const t = 512 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = jit(r, base, 0.05, 3, 0.1); g.fillRect(i * t, j * t, t, t); }
  g.strokeStyle = line; g.lineWidth = 3;
  for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * t, 0); g.lineTo(i * t, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * t); g.lineTo(512, i * t); g.stroke(); }
});
const paintWall = (key: string, base: string, stripe?: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 40 + r() * 80, 20 + r() * 40, r() * 3, 0, 6.283); g.fill(); }
  if (stripe) { g.fillStyle = stripe; g.fillRect(0, 440, 512, 30); }
});
const concreteTex = () => ctex("concrete", 512, 512, (g, r) => {
  g.fillStyle = "#c7c4bd"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 400; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.07)"; g.fillRect(r() * 512, r() * 512, 4, 4); }
  g.strokeStyle = "rgba(60,50,60,0.5)"; g.lineWidth = 3; g.strokeRect(0, 0, 512, 512);
});
// ---------------- props ----------------
export const cyl = (r0: number, r1: number, h: number, seg = 32) => { const g = new THREE.CylinderGeometry(r1, r0, h, seg); g.translate(0, h / 2, 0); return g; };
const At = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1));
/** an indoor room box (floor, 4 walls, ceiling), all faces pointing in */
const room = (b: Batch, cx: number, w: number, d: number, h: number, floor: THREE.Material, wall: THREE.Material, ceil: THREE.Material, tile = 1) => {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = -d / 2, z1 = d / 2;
  b.add(floorQ(x0, x1, z0, z1, 0, tile), floor, undefined, false);
  b.add(quad(V(x0, h, z0), V(x1, h, z0), V(x1, h, z1), V(x0, h, z1), w / 2, d / 2), ceil, undefined, false);
  b.add(wallZ(x0, x1, 0, h, z0, 2), wall, undefined, false);
  b.add(wallZ(x0, x1, 0, h, z1, 2, true), wall, undefined, false);
  b.add(wallX(z0, z1, 0, h, x0, 2), wall, undefined, false);
  b.add(wallX(z0, z1, 0, h, x1, 2, true), wall, undefined, false);
};
const mountain = (b: Batch, x: number, z: number, r: number, h: number, m: THREE.Material, seg = 7) => {
  const g = new THREE.ConeGeometry(r, h, seg, 3); g.translate(0, h / 2, 0);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); if (y > 0.05 && y < h - 0.05) { pos.setX(i, pos.getX(i) * (0.85 + 0.3 * Math.sin(i * 2.7))); pos.setZ(i, pos.getZ(i) * (0.85 + 0.3 * Math.cos(i * 1.9))); } }
  g.computeVertexNormals();
  b.add(g, m, At(x, -1, z, 0, x * 0.13));
};

const tree = (b: Batch, x: number, z: number, s: number, k = 0) => {
  const trunk = lam("trunk", () => ({ color: "#7a5a40" }));
  const leaves = [lam("leafA", () => ({ color: "#4f8f3e" })), lam("leafB", () => ({ color: "#6aa84a" })), lam("leafC", () => ({ color: "#3f7a3a" }))];
  b.add(cyl(0.2 * s, 0.14 * s, 2.4 * s, 10), trunk, At(x, 0, z));
  const L = leaves[k % 3], L2 = leaves[(k + 1) % 3];
  b.add(new THREE.SphereGeometry(1.35 * s, 16, 12), L, At(x, 2.9 * s, z));
  b.add(new THREE.SphereGeometry(1.0 * s, 14, 10), L2, At(x + 0.85 * s, 2.45 * s, z + 0.3 * s));
  b.add(new THREE.SphereGeometry(0.95 * s, 14, 10), L, At(x - 0.8 * s, 2.55 * s, z - 0.2 * s));
  b.add(new THREE.SphereGeometry(0.85 * s, 12, 10), L2, At(x + 0.1 * s, 3.85 * s, z - 0.1 * s));
};
const pine = (b: Batch, x: number, z: number, s: number) => {
  const trunk = lam("trunk", () => ({ color: "#7a5a40" })), dark = lam("pine", () => ({ color: "#2f6a44" }));
  b.add(cyl(0.16 * s, 0.12 * s, 1.2 * s, 8), trunk, At(x, 0, z));
  for (let i = 0; i < 3; i++) { const g = new THREE.ConeGeometry((1.5 - i * 0.35) * s, 2.0 * s, 10); g.translate(0, 1.0 * s, 0); b.add(g, dark, At(x, (1.0 + i * 1.1) * s, z)); }
};
const hill = (b: Batch, x: number, z: number, r: number, h: number, m: THREE.Material) => {
  const g = new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1.3, h / r, 1); b.add(g, m, At(x, -1, z));
};

void water; void cloudHD; void mountain; void pine;

void tiles; void concreteTex; void hill; void tree; void T;

// ======================= the outage short's places =======================
const plankTex = () => ctex("storePlank", 512, 512, (g, r) => {
  for (let i = 0; i < 8; i++) { g.fillStyle = jit(r, "#d9b98e", 0.04, 3, 0.06); g.fillRect(0, i * 64, 512, 64); g.fillStyle = "rgba(60,36,30,0.55)"; g.fillRect(0, i * 64, 512, 3);
    const off = (i * 197) % 512; g.fillRect(off, i * 64, 3, 64); }
});
const woodTop = () => ctex("tableWood", 512, 256, (g, r) => {
  for (let i = 0; i < 6; i++) { g.fillStyle = jit(r, "#e2c597", 0.03, 2, 0.05); g.fillRect(0, i * 43, 512, 43); g.fillStyle = "rgba(90,60,40,0.35)"; g.fillRect(0, i * 43, 512, 2); }
});

/** the café (x 800): warm plank floor, cream walls with a sage dado, a long counter (wood front, white top) with an espresso
 *  machine, a cake dome, a cup stack and a till pad; a chalkboard of doodles (no text), mug shelves, pendant lamps, a big
 *  bright window on the left wall, plants. Round tables + chairs are posed per shot in world.ts. */
export const buildCafe = (root: THREE.Object3D) => {
  const b = new Batch();
  const X = ROOM, Dz = 8, H = 3.2;
  room(b, X, 9, Dz, H, lam("cfFloor", () => ({ map: rep(plankTex(), 1, 1) })), lam("cfWall", () => ({ map: paintWall("cfWallT", "#f1e2c6") })), lam("cfCeil", () => ({ color: "#f6efe4" })), 1.6);
  // sage dado on all walls
  const sage = lam("sage", () => ({ color: "#8fae8b" }));
  b.add(B(X - 4.5, 0, -4.0, X + 4.5, 0.95, -3.97), sage, undefined, false);
  b.add(B(X - 4.5, 0, -4.0, X - 4.47, 0.95, 4.0), sage, undefined, false);
  b.add(B(X + 4.47, 0, -4.0, X + 4.5, 0.95, 4.0), sage, undefined, false);
  // counter: wood slat front, white top, dark kick
  const c = COUNTER, wood = lam("ctrWood", () => ({ map: rep(plankTex(), 1, 1), color: "#d79a64" })), white = lam("ctrWhite", () => ({ color: "#f4f2ee" })), dark = lam("monBlack", () => ({ color: "#2b2f3a" }));
  b.add(B(c.x0, 0.1, c.z0, c.x1, c.y - 0.05, c.z1), wood);
  b.add(B(c.x0, 0, c.z0 + 0.05, c.x1, 0.1, c.z1 - 0.05), dark);
  b.add(B(c.x0 - 0.04, c.y - 0.05, c.z0 - 0.04, c.x1 + 0.04, c.y, c.z1 + 0.06), white);
  // espresso machine (steel box, dark top, two group heads, glowing gauge)
  const steel = lam("steel", () => ({ color: "#c9ced8" })), red = lam("espRed", () => ({ color: "#d8573f" }));
  const ex = X + 1.0;
  b.add(B(ex - 0.34, c.y, c.z0 + 0.06, ex + 0.34, c.y + 0.42, c.z0 + 0.46), red);
  b.add(B(ex - 0.36, c.y + 0.42, c.z0 + 0.04, ex + 0.36, c.y + 0.46, c.z0 + 0.48), steel);
  for (const dx of [-0.16, 0.16]) { b.add(cyl(0.04, 0.04, 0.06, 14), steel, At(ex + dx, c.y + 0.16, c.z0 + 0.5)); b.add(cyl(0.035, 0.03, 0.06, 12), dark, At(ex + dx, c.y + 0.1, c.z0 + 0.5)); }
  b.add(new THREE.SphereGeometry(0.035, 12, 8), glow("gauge", "#fff1c0", 1.6), At(ex, c.y + 0.32, c.z0 + 0.47), false);
  for (let i = 0; i < 4; i++) b.add(cyl(0.035, 0.03, 0.06, 12), white, At(ex - 0.26 + i * 0.09, c.y + 0.46, c.z0 + 0.25));
  // cake dome on a stand + cup stack + till pad
  const gl = lam("domeGlass", () => ({ color: "#dfeef5" }));
  b.add(cyl(0.18, 0.18, 0.03, 20), white, At(X - 0.85, c.y + 0.12, -2.8)); b.add(cyl(0.03, 0.03, 0.12, 8), white, At(X - 0.85, c.y, -2.8));
  b.add(cyl(0.12, 0.12, 0.1, 20), lam("cakePink", () => ({ color: "#f2a7b8" })), At(X - 0.85, c.y + 0.15, -2.8));
  const dome = new THREE.SphereGeometry(0.17, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2); b.add(dome, gl, At(X - 0.85, c.y + 0.15, -2.8));
  for (let i = 0; i < 3; i++) b.add(cyl(0.045, 0.04, 0.07, 14), white, At(X + 1.4, c.y + i * 0.07, -2.75));
  b.add(B(X + 1.55, c.y, -2.95, X + 1.8, c.y + 0.16, -2.75), dark);
  // back wall: chalkboard of doodles (cup, croissant, leaf, heart; no text), mug shelves, pendant lamps
  const chalk = lam("chalk", () => ({ map: ctex("chalkT", 512, 256, (g) => {
    g.fillStyle = "#2f3b36"; g.fillRect(0, 0, 512, 256); g.strokeStyle = "#c98a4a"; g.lineWidth = 16; g.strokeRect(0, 0, 512, 256);
    g.strokeStyle = "rgba(240,240,230,0.85)"; g.lineWidth = 6; g.lineCap = "round";
    g.beginPath(); g.moveTo(70, 90); g.lineTo(150, 90); g.lineTo(140, 170); g.lineTo(80, 170); g.closePath(); g.stroke();
    g.beginPath(); g.arc(155, 125, 18, -1.4, 1.4); g.stroke();
    g.beginPath(); g.ellipse(290, 130, 60, 30, 0, Math.PI, 0); g.stroke(); g.beginPath(); g.moveTo(230, 130); g.lineTo(350, 130); g.stroke();
    g.strokeStyle = "rgba(255,190,200,0.9)"; g.beginPath(); g.moveTo(440, 160); g.bezierCurveTo(380, 110, 420, 70, 440, 100); g.bezierCurveTo(460, 70, 500, 110, 440, 160); g.stroke();
    g.strokeStyle = "rgba(170,230,170,0.9)"; g.beginPath(); g.ellipse(430, 60, 30, 14, -0.5, 0, 6.283); g.stroke();
  }) }));
  b.add(wallZ(X - 0.9, X + 1.5, 1.75, 2.75, -3.96, 2.4), chalk, undefined, false);
  const shelf = lam("shelf", () => ({ color: "#c98a4a" }));
  const mugs = ["#ffd166", "#ff8fb1", "#8ee3c8", "#9fb4ff", "#ffffff"].map((cc, i) => lam("mug" + i, () => ({ color: cc })));
  for (const y of [1.7, 2.2]) { b.add(B(X - 3.2, y, -4.0, X - 1.6, y + 0.04, -3.75), shelf); for (let i = 0; i < 5; i++) b.add(cyl(0.05, 0.05, 0.11, 12), mugs[(i + (y > 2 ? 2 : 0)) % 5], At(X - 3.05 + i * 0.32, y + 0.04, -3.86)); }
  for (const y of [1.7, 2.2]) { b.add(B(X + 2.0, y, -4.0, X + 3.6, y + 0.04, -3.75), shelf); for (let i = 0; i < 4; i++) b.add(new THREE.SphereGeometry(0.1, 12, 8), lam(i % 2 ? "leafA" : "leafB", () => ({ color: i % 2 ? "#4f8f3e" : "#6aa84a" })), At(X + 2.2 + i * 0.42, y + 0.13, -3.87)); }
  for (const px of [-0.7, 0.4, 1.5]) {
    b.add(cyl(0.006, 0.006, 0.7, 6), dark, At(X + px, H - 0.7, -2.8), false);
    const shade = new THREE.ConeGeometry(0.2, 0.2, 20, 1, true); shade.translate(0, -0.1, 0);
    b.add(shade, lam("lampShade", () => ({ color: "#2f5d50", side: THREE.DoubleSide })), At(X + px, H - 0.7, -2.8), false);
    b.add(new THREE.SphereGeometry(0.07, 12, 8), glow("bulb", "#ffe2a8", 2.6), At(X + px, H - 0.92, -2.8), false);
  }
  // left wall: a big bright window (emissive panes + white frame) with a sill plant
  const pane = glow("pane", "#dff0ff", 1.25), frame = lam("winFrame", () => ({ color: "#f8f6f0" }));
  b.add(wallX(-2.6, 2.6, 0.95, 2.7, X - 4.49, 5.2), pane, undefined, false);
  for (const z of [-2.65, -0.9, 0.9, 2.65]) b.add(B(X - 4.5, 0.9, z - 0.05, X - 4.4, 2.75, z + 0.05), frame);
  b.add(B(X - 4.5, 0.9, -2.7, X - 4.3, 0.98, 2.7), frame); b.add(B(X - 4.5, 2.7, -2.7, X - 4.4, 2.78, 2.7), frame);
  b.add(B(X - 4.5, 1.8, -2.65, X - 4.42, 1.85, 2.65), frame);
  // right wall: framed art (colour blocks) + floor plants
  const art = (key: string, cols: string[]) => lam(key, () => ({ map: ctex(key, 256, 320, (g) => {
    g.fillStyle = cols[0]; g.fillRect(0, 0, 256, 320); g.fillStyle = cols[1]; g.beginPath(); g.arc(128, 140, 70, 0, 6.283); g.fill();
    g.fillStyle = cols[2]; g.fillRect(0, 230, 256, 90); g.strokeStyle = "#3a2a20"; g.lineWidth = 14; g.strokeRect(0, 0, 256, 320); }) }));
  b.add(wallX(-1.4, -0.6, 1.4, 2.4, X + 4.48, 0.8, true), art("artA", ["#ffe8b0", "#ff7a59", "#5b8f7a"]), undefined, false);
  b.add(wallX(0.2, 1.0, 1.5, 2.5, X + 4.48, 0.8, true), art("artB", ["#d6f0ff", "#f2a7b8", "#ffd166"]), undefined, false);
  for (const [px, pz] of [[3.9, -3.4], [-3.9, 3.4], [3.9, 3.0]] as [number, number][]) {
    b.add(cyl(0.22, 0.17, 0.5, 14), lam("pot2", () => ({ color: "#e8d8c4" })), At(X + px, 0, pz));
    for (let i = 0; i < 7; i++) b.add(new THREE.SphereGeometry(0.22, 10, 8), lam(i % 2 ? "leafA" : "leafB", () => ({ color: i % 2 ? "#4f8f3e" : "#6aa84a" })), At(X + px + 0.14 * Math.cos(i * 1.3), 0.62 + 0.13 * i, pz + 0.14 * Math.sin(i * 1.3)));
  }
  b.build(root);
};

/** a round café table with two chairs behind it (seat height .46), built at the origin; world.ts poses it per shot */
export const makeTable = () => {
  const g = new THREE.Group();
  const top = lam("tblTop", () => ({ map: woodTop() })), dark = lam("monBlack", () => ({ color: "#2b2f3a" })), chair = lam("chair", () => ({ color: "#3f6f62" }));
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, mx?: THREE.Matrix4) => { const me = new THREE.Mesh(geo, m); if (mx) me.applyMatrix4(mx); me.castShadow = true; me.receiveShadow = true; g.add(me); return me; };
  add(cyl(0.4, 0.4, 0.04, 28), top, At(0, 0.72, 0));
  add(cyl(0.035, 0.035, 0.72, 10), dark); add(cyl(0.22, 0.2, 0.03, 20), dark);
  const chairs = new THREE.Group(); g.add(chairs); g.userData.chairs = chairs;
  for (const s of [-1, 1]) {
    const ch = new THREE.Group(); ch.userData.side = s; chairs.add(ch);
    const m1 = new THREE.Mesh(B(-0.2, 0.42, -0.2, 0.2, 0.46, 0.2), chair); const m2 = new THREE.Mesh(B(-0.2, 0.46, -0.24, 0.2, 0.95, -0.2), chair);
    ch.add(m1, m2);
    for (const [lx, lz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) ch.add(new THREE.Mesh(B(lx - 0.02, 0, lz - 0.02, lx + 0.02, 0.42, lz + 0.02), dark));
  }
  // cups on the table
  const cup = lam("mug0", () => ({ color: "#ffd166" })), cup2 = lam("mug4", () => ({ color: "#ffffff" }));
  add(cyl(0.045, 0.04, 0.09, 14), cup, At(-0.15, 0.74, 0.1)); add(cyl(0.045, 0.04, 0.09, 14), cup2, At(0.16, 0.74, 0.05));
  add(cyl(0.09, 0.09, 0.01, 18), cup2, At(0.0, 0.74, -0.12));
  return g;
};
