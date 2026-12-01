// The places of the grenade short (crash-test yard + the electric SUV on jack stands), built from boxes, cylinders and painted Canvas2D textures (two-tone lit, inked by
// the world ink pass): airport, control room, US flight map, highway.
// Static geometry is merged per material; moving parts (planes, truck, screens, the floppy) live in world.ts.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, jit, grassHD, rep, water, facadeHD, roofHD, cloudHD } from "./paint";
import { twoTone } from "./shade";
import { CEIL, AISLE, BAYW, BAYD, WALLZ, bayX, FREE, ROBOT, LANE, EXT, KIOSK } from "./story";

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

void water; void cloudHD; void mountain; void pine; void room; void hill; void tiles; void paintWall; void concreteTex; void wallX; void T;

const slabTex = () => ctex("slab", 512, 512, (g, r) => {
  g.fillStyle = "#d3cdc1"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 500; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.06)"; g.fillRect(r() * 512, r() * 512, 4, 4); }
  g.strokeStyle = "rgba(60,50,60,0.45)"; g.lineWidth = 4; g.strokeRect(0, 0, 512, 512);
});
const hazard = () => ctex("hazard", 512, 64, (g) => {
  g.fillStyle = "#f2c22a"; g.fillRect(0, 0, 512, 64);
  g.fillStyle = "#2b2630"; for (let x = -64; x < 576; x += 64) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 32, 64); g.lineTo(x + 64, 0); g.lineTo(x + 32, 0); g.fill(); }
});
// ======================= the underground car park + the street outside the skyscraper =======================
/** epoxy floor: muted green with soft wear patches and a faint grain (no letters, no cracks) */
const epoxyTex = (key: string, base: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(20,30,30,0.05)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 50 + r() * 90, 20 + r() * 40, r() * 3, 0, 6.283); g.fill(); }
  for (let i = 0; i < 500; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"; g.fillRect(r() * 512, r() * 512, 3, 3); }
});
/** painted wall: cream above, a green band below with a thin yellow line */
const garageWall = () => ctex("garageWall", 512, 512, (g, r) => {
  g.fillStyle = "#e6e0d2"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 30; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 40 + r() * 80, 20 + r() * 40, r() * 3, 0, 6.283); g.fill(); }
  g.fillStyle = "#3f9268"; g.fillRect(0, 512 - 205, 512, 205);
  g.fillStyle = "#f2c22a"; g.fillRect(0, 512 - 220, 512, 14);
});
/** pillar faces: cream with a green foot band and black-yellow corner chevrons */
const pillarTex = () => ctex("pillar", 256, 1024, (g) => {
  g.fillStyle = "#ece6d8"; g.fillRect(0, 0, 256, 1024);
  g.fillStyle = "#3f9268"; g.fillRect(0, 1024 - 300, 256, 300);
  g.fillStyle = "#f2c22a"; g.fillRect(0, 1024 - 300 - 160, 256, 160);
  g.fillStyle = "#2b2630"; for (let y = 1024 - 300 - 160 - 40; y < 1024 - 300 + 40; y += 56) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y - 90); g.lineTo(256, y - 62); g.lineTo(0, y + 28); g.fill(); }
  g.fillStyle = "#3f9268"; g.fillRect(0, 1024 - 300, 256, 300);
});
const ceilTex = () => ctex("ceil", 512, 512, (g, r) => {
  g.fillStyle = "#c9c6bf"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 300; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)"; g.fillRect(r() * 512, r() * 512, 5, 5); }
  g.strokeStyle = "rgba(60,50,60,0.35)"; g.lineWidth = 4; g.strokeRect(0, 0, 512, 512);
});
/** a white floor arrow pointing +x (centred at x, z), length L */
const arrowGeo = (x: number, z: number, L: number, y = 0.012) => {
  const w = 0.22, hw = 0.55, hl = 0.9;
  const pts: [number, number][] = [[-L / 2, -w], [L / 2 - hl, -w], [L / 2 - hl, -hw], [L / 2, 0], [L / 2 - hl, hw], [L / 2 - hl, w], [-L / 2, w]];
  const sh = new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(x + u, -(z + v))));
  const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
  return g;
};
/** the indicator light over each bay: green = free, red = taken (index -> material set in world.ts for flips) */
export const BAY_LIGHTS: { k: number; side: number; mesh: THREE.Mesh }[] = [];
export const bayLightMat = (free: boolean) => glow(free ? "bayFree" : "bayTaken", free ? "#46f07a" : "#ff4a3a", free ? 2.4 : 2.0);
/** dome security cameras on the ceiling (world points of their lenses, for scan cones / signals) */
export const DOMES: [number, number, number][] = [];

export const buildGarage = (root: THREE.Object3D) => {
  const b = new Batch();
  const X0 = -44, X1 = 44, ZW = WALLZ;
  const aisleM = lam("aisle", () => ({ map: rep(epoxyTex("epoxyA", "#7f9c8c"), (X1 - X0) / 6, 1) }));
  const bayM = lam("bayFloor", () => ({ map: rep(epoxyTex("epoxyB", "#8d9e97"), (X1 - X0) / 6, 1) }));
  b.add(floorQ(X0, X1, -AISLE, AISLE, 0, 1), aisleM, undefined, false);
  b.add(floorQ(X0, X1, AISLE, ZW, 0, 1), bayM, undefined, false);
  b.add(floorQ(X0, X1, -ZW, -AISLE, 0, 1), bayM, undefined, false);
  // ceiling + walls (never cast)
  b.add(quad(V(X0, CEIL, -ZW), V(X1, CEIL, -ZW), V(X1, CEIL, ZW), V(X0, CEIL, ZW), (X1 - X0) / 4, (2 * ZW) / 4), lam("ceilM", () => ({ map: rep(ceilTex(), 1, 1) })), undefined, false);
  const wm = lam("gWall", () => ({ map: rep(garageWall(), 1, 1) }));
  b.add(wallZ(X0, X1, 0, CEIL, -ZW, 3), wm, undefined, false);
  b.add(wallZ(X0, X1, 0, CEIL, ZW, 3, true), wm, undefined, false);
  b.add(wallX(-ZW, ZW, 0, CEIL, X0, 3), wm, undefined, false);
  b.add(wallX(-ZW, ZW, 0, CEIL, X1, 3, true), wm, undefined, false);
  // bay lines (white), aisle edge lines, a dashed yellow centre line, white arrows
  const white = lam("lineW", () => ({ color: "#f4f1e8" })), yellow = lam("lineY", () => ({ color: "#f2c22a" }));
  for (let x = Math.ceil(X0 / BAYW) * BAYW; x <= X1; x += BAYW) for (const s of [-1, 1]) {
    const z0 = s * (AISLE + 0.25), z1 = s * (AISLE + BAYD - 0.2);
    b.add(floorQ(x - 0.06, x + 0.06, Math.min(z0, z1), Math.max(z0, z1), 0.008, 1), white, undefined, false);
  }
  for (const s of [-1, 1]) b.add(floorQ(X0, X1, s * AISLE - 0.06, s * AISLE + 0.06, 0.008, 1), white, undefined, false);
  for (let x = X0; x < X1; x += 3) b.add(floorQ(x, x + 1.6, 0.85, 0.97, 0.008, 1), yellow, undefined, false);
  for (const x of [-20, -9, 4.5, 16, 28]) b.add(arrowGeo(x, LANE, 2.6), white, undefined, false);
  // wheel stops at the back of every bay
  const stopM = lam("wheelStop", () => ({ color: "#f2c22a" }));
  for (let k = Math.ceil(X0 / BAYW); k * BAYW < X1 - 1; k++) for (const s of [-1, 1]) {
    const x = bayX(k), z = s * (AISLE + BAYD - 0.75);
    b.add(B(x - 0.7, 0, z - 0.09, x + 0.7, 0.12, z + 0.09), stopM);
  }
  // pillars on the bay lines at the aisle edge, every 3 bays
  const pm = lam("pillarM", () => ({ map: pillarTex() }));
  for (let x = -39; x <= 42; x += 3 * BAYW) for (const s of [-1, 1]) {
    const z = s * (AISLE + 0.42);
    b.add(B(x - 0.32, 0, z - 0.32, x + 0.32, CEIL, z + 0.32), pm);
  }
  // ceiling: light strips (emissive, bloom), sprinkler pipe (red), a grey duct, bay indicator lights, dome cameras
  const strip = glow("strip", "#fffaf0", 2.6), housing = lam("housing", () => ({ color: "#e8e6e0" }));
  for (let x = X0 + 1; x < X1; x += BAYW) for (const z of [-1.7, 1.7, 5.6, -5.6]) {
    b.add(B(x - 0.62, CEIL - 0.08, z - 0.09, x + 0.62, CEIL, z + 0.09), housing, undefined, false);
    b.add(quad(V(x - 0.56, CEIL - 0.081, z + 0.05), V(x + 0.56, CEIL - 0.081, z + 0.05), V(x + 0.56, CEIL - 0.081, z - 0.05), V(x - 0.56, CEIL - 0.081, z - 0.05)), strip, undefined, false);
  }
  const red = lam("pipeRed", () => ({ color: "#d0402f" })), duct = lam("duct", () => ({ color: "#aeb4bc" }));
  for (const z of [0.3, -3.6]) { const g = new THREE.CylinderGeometry(0.05, 0.05, X1 - X0, 10); g.rotateZ(Math.PI / 2); b.add(g, red, At(0, CEIL - 0.22, z), false); }
  b.add(B(X0, CEIL - 0.42, 3.9, X1, CEIL - 0.02, 4.6), duct, undefined, false);
  for (let k = Math.ceil(X0 / BAYW); k * BAYW < X1 - 1; k++) for (const s of [-1, 1]) {
    const free = FREE.some(([fk, fs]) => fk === k && fs === s);
    const x = bayX(k), z = s * (AISLE + 0.15);
    b.add(cyl(0.012, 0.012, 0.25, 6), housing, At(x, CEIL - 0.25, z), false);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.2), bayLightMat(free)); m.position.set(x, CEIL - 0.32, z); root.add(m);
    BAY_LIGHTS.push({ k, side: s, mesh: m });
  }
  const domeBase = lam("domeBase", () => ({ color: "#f2f0ea" })), domeGlass = lam("domeGlass", () => ({ color: "#2c3446" }));
  for (const x of [-15.6, -7.8, 0, 7.8, 15.6]) for (const z of [0.0]) {
    b.add(cyl(0.2, 0.2, 0.06, 20), domeBase, At(x, CEIL - 0.06, z), false);
    const hs = new THREE.SphereGeometry(0.16, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); b.add(hs, domeGlass, At(x, CEIL - 0.06, z), false);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), glow("domeLed", "#ff3b2f", 3)); led.position.set(x + 0.13, CEIL - 0.1, z + 0.05); root.add(led);
    DOMES.push([x, CEIL - 0.18, z]);
  }
  // the robot's platform: a low square with a black-yellow edge
  const hz = lam("hazardM", () => ({ map: hazard() }));
  b.add(B(ROBOT.x - 0.45, 0, ROBOT.z - 0.45, ROBOT.x + 0.45, 0.07, ROBOT.z + 0.45), lam("platTop", () => ({ color: "#5b6270" })));
  for (const s of [-1, 1]) b.add(B(ROBOT.x - 0.46, 0.0, ROBOT.z + s * 0.45 - 0.005, ROBOT.x + 0.46, 0.08, ROBOT.z + s * 0.45 + 0.005), hz, undefined, false);
  // the kiosk by a pillar: a tall standing desk with a laptop (screen glow) and a little sign post
  const desk = lam("desk", () => ({ color: "#3f6fa8" })), deskTop = lam("deskTop", () => ({ color: "#e8e2d4" }));
  const K = KIOSK;
  b.add(B(K.x - 0.6, 0, K.z - 0.28, K.x + 0.6, 1.02, K.z + 0.28), desk);
  b.add(B(K.x - 0.66, 1.02, K.z - 0.32, K.x + 0.66, 1.07, K.z + 0.32), deskTop);
  b.add(B(K.x - 0.22, 1.07, K.z - 0.26, K.x + 0.22, 1.09, K.z + 0.02), lam("laptop", () => ({ color: "#bfc4cc" })));
  // cones near the robot
  const cone = lam("cone", () => ({ color: "#ff7a1e" })), cw = lam("coneW", () => ({ color: "#f4f0e6" }));
  for (const [x, z] of [[ROBOT.x - 1.0, -2.75], [ROBOT.x + 2.6, -2.75]] as [number, number][]) {
    const g1 = new THREE.ConeGeometry(0.17, 0.5, 16); g1.translate(0, 0.25, 0); b.add(g1, cone, At(x, 0, z));
    b.add(cyl(0.12, 0.1, 0.07, 16), cw, At(x, 0.22, z));
    b.add(B(x - 0.2, 0, z - 0.2, x + 0.2, 0.035, z + 0.2), cone);
  }
  // parked cars in every bay that is not free
  const cols = ["#d9dde3", "#2b2f3a", "#9aa3b0", "#b8463c", "#e9e6df", "#4a6fa0", "#6f7d6a", "#2f9bb0", "#f2efe8", "#7a4f9a"];
  let n = 0;
  for (let k = -16; k <= 15; k++) for (const s of [-1, 1]) {
    if (FREE.some(([fk, fs]) => fk === k && fs === s)) continue;
    const x = bayX(k) + 0.05 * Math.sin(k * 3.1 + s), z = s * (AISLE + BAYD / 2 + 0.05), yaw = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    addCarToBatch(b, cols[(n * 7 + (s > 0 ? 3 : 0)) % cols.length], At(x, 0.07, z, 0, yaw + 0.02 * Math.sin(k * 5.3)));
    n++;
  }
  // the laptop screen (emissive) + its lid
  const lid = new THREE.Mesh(boxGeo(V(-0.22, 0, -0.012), V(0.22, 0.3, 0.012), 0, true), lam("laptop", () => ({ color: "#bfc4cc" })));
  lid.position.set(K.x, 1.09, K.z - 0.24); lid.rotation.x = 0.25; root.add(lid);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.26), glow("laptopScr", "#8fe6ff", 1.3)); scr.position.set(0, 0.15, 0.014); lid.add(scr);
  b.build(root);
};

/** the street outside: a plaza, the tall tapering skyscraper on its mall podium, the car park ramp, low blocks, trees */
const towerTex = () => ctex("towerGlass", 512, 1024, (g, r) => {
  g.fillStyle = "#b9cde0"; g.fillRect(0, 0, 512, 1024);
  for (let y = 0; y < 1024; y += 16) { g.fillStyle = y % 32 ? "rgba(70,96,130,0.32)" : "rgba(255,255,255,0.18)"; g.fillRect(0, y, 512, 6); }
  for (let x = 0; x < 512; x += 64) { g.fillStyle = "rgba(60,70,90,0.25)"; g.fillRect(x, 0, 4, 1024); }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(r() * 512, r() * 1024, 60, 30); }
});
const blockTex = (key: string, wall: string, win: string) => ctex(key, 512, 512, (g) => {
  g.fillStyle = wall; g.fillRect(0, 0, 512, 512);
  for (let y = 30; y < 512; y += 64) for (let x = 24; x < 512; x += 64) { g.fillStyle = win; g.fillRect(x, y, 36, 34); g.strokeStyle = "rgba(40,30,40,0.5)"; g.lineWidth = 3; g.strokeRect(x, y, 36, 34); }
});
export const buildStreet = (root: THREE.Object3D) => {
  const b = new Batch(), X = EXT.x;
  b.add(floorQ(X - 190, X + 190, -190, 190, -0.02, 380), lam("sGrass", () => ({ map: rep(grassHD(), 30, 30) })), undefined, false);
  b.add(floorQ(X - 60, X + 70, -60, 50, 0.0, 1), lam("plaza", () => ({ map: rep(slabTex(), 40, 36) })), undefined, false);
  // road in front
  b.add(floorQ(X - 120, X + 120, 16, 26, 0.006, 1), lam("road", () => ({ color: "#5b5f6a" })), undefined, false);
  for (let x = X - 118; x < X + 118; x += 6) b.add(floorQ(x, x + 3, 20.9, 21.1, 0.012, 1), lam("lineW", () => ({ color: "#f4f1e8" })), undefined, false);
  // the tower: a tall tapering 8-sided shaft on a podium, a slim crown and a spire
  const glass = lam("towerG", () => ({ map: towerTex() }));
  const sh = new THREE.CylinderGeometry(6.5, 21, 230, 8, 12, true); sh.translate(0, 115, 0);
  const pos = sh.attributes.position;
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), k = 1 - 0.18 * Math.sin((y / 230) * Math.PI); pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k); }
  sh.computeVertexNormals();
  b.add(sh, glass, At(X, 22, -48, 0, Math.PI / 8));
  b.add(new THREE.CylinderGeometry(3.4, 6.2, 22, 8).translate(0, 11, 0), lam("crown", () => ({ color: "#d7e2ee" })), At(X, 252, -48, 0, Math.PI / 8));
  b.add(cyl(0.9, 0.2, 26, 8), lam("spire", () => ({ color: "#e8eef4" })), At(X, 274, -48));
  // podium (the mall) with a band of glass, the car park ramp cut into its front-right corner
  const pod = lam("podium", () => ({ color: "#e6dccb" })), podG = lam("podGlass", () => ({ color: "#6e8fb3" }));
  b.add(B(X - 46, 0, -78, X + 6, 22, -20), pod);
  b.add(B(X - 46, 8, -20.02, X + 6, 16, -19.98), podG, undefined, false);
  b.add(B(X + 6, 0, -78, X + 40, 12, -20), pod);
  b.add(B(X + 6, 12, -78, X + 40, 13, -19.4), lam("podCap", () => ({ color: "#f4efe6" })));
  // ramp: a dark mouth in the podium face, a sloping floor, side walls, a striped barrier arm, a green "go" lamp
  const mouth = lam("mouth", () => ({ color: "#1e2230" }));
  b.add(quad(V(X + 10, -2.5, -19.95), V(X + 18, -2.5, -19.95), V(X + 18, 4.2, -19.95), V(X + 10, 4.2, -19.95)), mouth, undefined, false);
  b.add(B(X + 9.4, 4.2, -20.2, X + 18.6, 5.0, -19.6), lam("rampLintel", () => ({ color: "#3f9268" })));
  const rampG = new THREE.BufferGeometry().copy(quad(V(X + 10, -2.5, -20), V(X + 18, -2.5, -20), V(X + 18, 0.005, -6), V(X + 10, 0.005, -6), 2, 4));
  b.add(rampG, lam("rampM", () => ({ map: rep(epoxyTex("epoxyR", "#7a8f86"), 1, 1) })), undefined, false);
  for (const x of [X + 9.7, X + 18.0]) b.add(B(x, -2.5, -20, x + 0.3, 1.1, -6), lam("rampWall", () => ({ color: "#d9d2c4" })));
  b.add(B(X + 9.6, 0, -6.4, X + 9.9, 1.1, -6.1), lam("barrierPost", () => ({ color: "#f2c22a" })));
  b.add(B(X + 9.9, 0.95, -6.3, X + 15.5, 1.05, -6.2), lam("hazardM", () => ({ map: hazard() })));
  // neighbouring blocks and trees
  const blocks: [number, number, number, number, number, string][] = [[-120, -60, -95, -20, 38, "bA"], [60, 110, -100, -40, 30, "bB"], [-110, -70, 40, 70, 22, "bC"], [70, 120, 40, 80, 26, "bA"], [-150, -125, -40, 10, 46, "bB"]];
  for (const [x0, x1, z0, z1, h, k] of blocks) b.add(B(X + x0, 0, z0, X + x1, h, z1, 0), lam("blk" + k, () => ({ map: k === "bA" ? blockTex("blkA", "#d8c7a8", "#8fb0d0") : k === "bB" ? blockTex("blkB", "#c9a48e", "#a9c4dc") : blockTex("blkC", "#b8c4cc", "#e9eef2") })));
  for (let i = 0; i < 14; i++) tree(b, X - 56 + i * 8, 13 + 1.5 * Math.sin(i), 1.1, i % 3);
  b.build(root);
};
// ---------------- the electric SUV ----------------
const addParts = (g: THREE.Object3D, parts: [THREE.BufferGeometry, THREE.Material][]) => {
  for (const [geo, m] of parts) { const mesh = new THREE.Mesh(geo, m); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); }
};
/** the skid shield under the pack (seen from below): brushed steel with bolt rows; dent = a round dent with a small
 *  punched hole (petals bent in) and soot around it; a hairline crack near the left end with a tiny dark gap */
const shieldTex = (dent: boolean, soot: boolean) => ctex(`shield${dent ? 1 : 0}${soot ? 1 : 0}`, 1024, 512, (g, r) => {
  g.fillStyle = "#d3d6dc"; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 120; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.10)" : "rgba(40,40,60,0.07)"; g.fillRect(0, r() * 512, 1024, 2 + r() * 3); }
  g.strokeStyle = "rgba(40,36,50,0.55)"; g.lineWidth = 6; g.strokeRect(8, 8, 1008, 496);
  g.fillStyle = "#6c7280"; for (let x = 60; x < 1000; x += 110) for (const y of [36, 476]) { g.beginPath(); g.arc(x, y, 9, 0, 6.283); g.fill(); }
  // stiffening ribs
  g.strokeStyle = "rgba(60,64,80,0.35)"; g.lineWidth = 10; for (const y of [170, 342]) { g.beginPath(); g.moveTo(40, y); g.lineTo(984, y); g.stroke(); }
  const cx = 560, cy = 256;
  if (soot) { const gr = g.createRadialGradient(cx, cy, 0, cx, cy, 260); gr.addColorStop(0, "rgba(46,40,48,0.7)"); gr.addColorStop(0.5, "rgba(70,60,66,0.35)"); gr.addColorStop(1, "rgba(70,60,66,0)"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512); }
  if (dent) {
    // the dent: a shaded bowl (light rim on one side, dark on the other)
    const d = g.createRadialGradient(cx - 30, cy - 25, 10, cx, cy, 120);
    d.addColorStop(0, "rgba(255,255,255,0.0)"); d.addColorStop(0.6, "rgba(30,28,40,0.35)"); d.addColorStop(0.85, "rgba(255,255,255,0.35)"); d.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = d; g.beginPath(); g.ellipse(cx, cy, 125, 110, 0, 0, 6.283); g.fill();
    g.strokeStyle = "rgba(40,36,50,0.7)"; g.lineWidth = 5; g.beginPath(); g.ellipse(cx, cy, 118, 104, 0, 0, 6.283); g.stroke();
    // the punched hole: a small torn opening with a light bent rim
    const hp: [number, number][] = []; for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.283, r = k % 2 ? 22 : 36; hp.push([cx + 8 + r * Math.cos(a), cy + 4 + r * 0.8 * Math.sin(a)]); }
    g.fillStyle = "#e9ecf0"; g.beginPath(); hp.forEach(([x, y], k) => (k ? g.lineTo(x + (x - cx - 8) * 0.25, y + (y - cy - 4) * 0.25) : g.moveTo(x + (x - cx - 8) * 0.25, y + (y - cy - 4) * 0.25))); g.closePath(); g.fill();
    g.fillStyle = "#2f2a36"; g.beginPath(); hp.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
    g.strokeStyle = "#2a2630"; g.lineWidth = 4; g.stroke();
  }
});
export const SHIELD_TEX = { clean: () => shieldTex(false, false), sooty: () => shieldTex(false, true), dented: () => shieldTex(true, true) };
/** the electric SUV, 4.7 m, front toward +x, origin on the ground plan at its centre (world.ts sets y = CAR.lift).
 *  Teal body, open window frames, a near-side (+z) front door hinged at its front edge (door pivot group), the battery pack
 *  as a dark slab under the floor with a blue cooling band, and the steel skid shield under it (swappable map). */
export const makeCar = (col = "#2f9bb0") => {
  const g = new THREE.Group();
  const body = lam("carBody" + col, () => ({ color: col })), dark = lam("carDark", () => ({ color: "#2b2d36" })), grey = lam("carGrey", () => ({ color: "#b9bec8" }));
  const seat = lam("carSeat", () => ({ color: "#d8cbb2" })), pack = lam("pack", () => ({ color: "#3d4250" })), band = lam("packBand", () => ({ color: "#4fa8e8" }));
  const bx = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => boxGeo(V(x0, y0, z0), V(x1, y1, z1), 0, true);
  addParts(g, [
    [bx(-2.3, 0.42, -0.95, 2.3, 0.98, 0.95), body], // lower body
    [bx(-2.36, 0.4, -0.9, -2.28, 0.62, 0.9), grey], [bx(2.28, 0.4, -0.9, 2.38, 0.62, 0.9), grey], // bumpers
    [bx(1.1, 0.98, -0.92, 2.25, 1.06, 0.92), body], // bonnet
    [bx(2.3, 0.62, -0.55, 2.33, 0.8, 0.55), dark], // front panel
    [bx(1.02, 0.98, -0.93, 1.12, 1.55, -0.83), body], [bx(1.02, 0.98, 0.83, 1.12, 1.55, 0.93), body], // A pillars
    [bx(-0.08, 0.98, -0.95, 0.04, 1.55, -0.85), body], [bx(-0.08, 0.98, 0.85, 0.04, 1.55, 0.95), body], // B pillars
    [bx(-1.95, 0.98, -0.95, -1.7, 1.55, -0.85), body], [bx(-1.95, 0.98, 0.85, -1.7, 1.55, 0.95), body], // C pillars
    [bx(-2.0, 1.52, -0.92, 1.12, 1.62, 0.92), body], // roof
    [bx(-2.3, 0.98, -0.92, -1.95, 1.06, 0.92), body],
    [bx(-2.32, 0.98, -0.93, -2.02, 1.52, -0.84), body], [bx(-2.32, 0.98, 0.84, -2.02, 1.52, 0.93), body],
    [bx(-0.95, 0.55, -0.8, -0.2, 0.72, 0.8), seat], [bx(-1.05, 0.72, -0.8, -0.9, 1.25, 0.8), seat],
    [bx(0.25, 0.55, -0.75, 0.8, 0.7, -0.12), seat], [bx(0.18, 0.7, -0.75, 0.32, 1.1, -0.12), seat],
    [bx(0.25, 0.55, 0.12, 0.8, 0.7, 0.75), seat], [bx(0.18, 0.7, 0.12, 0.32, 1.1, 0.75), seat],
    [bx(0.95, 0.8, -0.88, 1.15, 1.0, 0.88), dark],
    [bx(-1.95, 0.98, -0.85, 0.96, 0.99, 0.85), seat],
    [bx(0.95, 1.08, -1.08, 1.08, 1.2, -0.93), body], [bx(0.95, 1.08, 0.93, 1.08, 1.2, 1.08), body], // mirrors
    // wheel arches (dark) so the hanging wheels read
    [bx(-1.85, 0.3, -0.97, -1.05, 0.42, 0.97), dark], [bx(1.05, 0.3, -0.97, 1.85, 0.42, 0.97), dark],
    // the battery pack (between the axles) + its blue cooling band
    [bx(-1.0, 0.16, -0.78, 1.0, 0.42, 0.78), pack],
    [bx(-1.01, 0.26, -0.79, 1.01, 0.31, 0.79), band],
    // coolant drain valve at the pack's rear-left corner
    [cylY(0.04, 0.09).translate(-0.85, 0.07, 0.42), grey],
  ]);
  // glass: slanted windscreen + rear glass, side glass (the door carries its own pane)
  const glass = new THREE.MeshLambertMaterial({ color: "#3e5274", side: THREE.DoubleSide }); twoTone(glass);
  const gq = (a: THREE.Vector3, b2: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => { const m = new THREE.Mesh(quad(a, b2, c, d), glass); m.castShadow = true; g.add(m); };
  gq(V(1.62, 1.06, -0.86), V(1.62, 1.06, 0.86), V(1.08, 1.53, 0.86), V(1.08, 1.53, -0.86));
  gq(V(-2.26, 1.06, 0.84), V(-2.26, 1.06, -0.84), V(-2.0, 1.52, -0.84), V(-2.0, 1.52, 0.84));
  gq(V(-1.7, 1.0, 0.905), V(-0.08, 1.0, 0.905), V(-0.08, 1.52, 0.905), V(-1.7, 1.52, 0.905));
  gq(V(-0.08, 1.0, -0.905), V(-1.7, 1.0, -0.905), V(-1.7, 1.52, -0.905), V(-0.08, 1.52, -0.905));
  gq(V(1.02, 1.0, -0.905), V(0.04, 1.0, -0.905), V(0.04, 1.52, -0.905), V(1.02, 1.52, -0.905));
  addParts(g, [[boxGeo(V(1.12, 1.0, -0.93), V(1.66, 1.07, 0.93), 0, true), body]]);
  // near-side door: dark opening behind it, the door panel on a pivot at its front edge (x 1.0)
  const hole = new THREE.Mesh(quad(V(-0.02, 0.45, 0.953), V(0.98, 0.45, 0.953), V(0.98, 0.97, 0.953), V(-0.02, 0.97, 0.953)), lam("doorHole", () => ({ color: "#3a3440" })));
  g.add(hole);
  const door = new THREE.Group(); door.position.set(1.0, 0, 0.955); g.add(door);
  addParts(door, [[bx(-1.0, 0.44, 0.0, 0.0, 0.98, 0.05), body], [bx(-0.42, 0.78, 0.05, -0.22, 0.82, 0.07), grey]]);
  { const m = new THREE.Mesh(quad(V(-0.98, 0.99, 0.02), V(-0.04, 0.99, 0.02), V(-0.04, 1.5, 0.02), V(-0.98, 1.5, 0.02)), glass); door.add(m); }
  // skid shield (separate mesh so its map swaps), bottom face visible from below
  const sm = new THREE.MeshLambertMaterial({ map: SHIELD_TEX.clean() });
  const shield = new THREE.Mesh(quad(V(-1.12, 0.12, -0.66), V(1.12, 0.12, -0.66), V(1.12, 0.12, 0.66), V(-1.12, 0.12, 0.66)), twoTone(sm));
  shield.castShadow = true; shield.receiveShadow = true; g.add(shield);
  addParts(g, [[bx(-1.12, 0.12, -0.66, 1.12, 0.16, 0.66), grey]]);
  // lights (emissive, intensity set per frame)
  const headM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 0.35, 0.3) });
  for (const z of [-0.66, 0.66]) { const hl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.36), headM); hl.position.set(2.32, 0.9, z); g.add(hl); }
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 1.0), headM); strip.position.set(2.33, 0.98, 0); g.add(strip);
  const tailM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.1, 0.08) });
  for (const z of [-0.7, 0.7]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.15, 0.4), tailM); m.position.set(-2.31, 0.9, z); g.add(m); }
  const cabM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 0.32, 0.36) });
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.18, 0.02), cabM); cab.position.set(1.0, 1.12, 0.1); cab.rotation.y = -Math.PI / 2 - 0.3; g.add(cab);
  // wheels (hanging free on the stands)
  const tyre = lam("tyre", () => ({ color: "#2b2f3a" })), hub = lam("hubC", () => ({ color: "#d9d6cf" }));
  for (const [x, z] of [[-1.45, 0.82], [-1.45, -0.82], [1.45, 0.82], [1.45, -0.82]] as [number, number][]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.26, 22).rotateX(Math.PI / 2), tyre); t.position.set(x, 0.3, z); t.castShadow = true; g.add(t);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.28, 12).rotateX(Math.PI / 2), hub); h.position.set(x, 0.3, z); g.add(h);
  }
  return { g, door, sm, shield, headM, tailM, cabM };
};
const cylY = (r: number, h: number) => { const c = new THREE.CylinderGeometry(r, r, h, 12); c.translate(0, -h / 2, 0); return c; };

/** a parked car merged into a static batch (no moving parts; lights dim) */
export const addCarToBatch = (b: Batch, col: string, m: THREE.Matrix4) => {
  const c = makeCar(col);
  c.g.updateMatrixWorld(true);
  c.g.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mat = mesh.material as THREE.Material;
    if (mesh === c.shield) return;
    b.add(mesh.geometry, mat, new THREE.Matrix4().multiplyMatrices(m, mesh.matrixWorld));
  });
};
