// The places of the degree short (graduation stage on a campus lawn, the student's room, the professor's office), built from
// boxes, cylinders and painted Canvas2D textures (two-tone lit, inked by the world ink pass). Static geometry is merged per
// material; moving parts (monitor picture, the pile of course books) live in world.ts.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, jit, grassHD, rep, water, facadeHD, roofHD, cloudHD } from "./paint";
import { twoTone } from "./shade";
import { KIT, CT, HOB, PANEL } from "./story";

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
const room = (b: Batch, cx: number, w: number, d: number, h: number, floor: THREE.Material, wall: THREE.Material, ceil: THREE.Material, tile = 1, front = true) => {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = -d / 2, z1 = d / 2;
  b.add(floorQ(x0, x1, z0, z1, 0, tile), floor, undefined, false);
  b.add(quad(V(x0, h, z0), V(x1, h, z0), V(x1, h, z1), V(x0, h, z1), w / 2, d / 2), ceil, undefined, false);
  b.add(wallZ(x0, x1, 0, h, z0, 2), wall, undefined, false);
  if (front) b.add(wallZ(x0, x1, 0, h, z1, 2, true), wall, undefined, false); // off when a lens sits behind it: the double-sided ink pass would see only this wall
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


// ======================= the boil short's kitchen =======================
const stripeWall = (key: string, a: string, c: string) => ctex(key, 512, 512, (g) => { g.fillStyle = a; g.fillRect(0, 0, 512, 512); g.fillStyle = c; for (let i = 0; i < 4; i++) g.fillRect(i * 128, 0, 64, 512); });
const checker = (key: string, a: string, c: string) => ctex(key, 512, 512, (g, r) => {
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = jit(r, (i + j) % 2 ? a : c, 0.03, 2, 0.05); g.fillRect(i * 128, j * 128, 128, 128); }
  g.strokeStyle = "rgba(60,40,50,0.35)"; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
});
/** the black glass hob top with the two zone circles + a little sensor dot (u along x, v along -z) */
const hobTex = () => ctex("hobTop", 512, 320, (g) => {
  g.fillStyle = "#1e2130"; g.fillRect(0, 0, 512, 320);
  const zone = (cx: number, cy: number, r: number) => { g.strokeStyle = "#8a90a8"; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, r, 0, 6.283); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r * 0.62, 0, 6.283); g.stroke(); };
  const u = (x: number) => ((x - (HOB.x - HOB.w / 2)) / HOB.w) * 512, v = (z: number) => ((HOB.z + HOB.d / 2 - z) / HOB.d) * 320;
  zone(u(KIT - 0.2), v(-1.98), 108); zone(u(KIT + 0.25), v(-2.0), 100);
  g.fillStyle = "rgba(255,255,255,0.08)"; g.beginPath(); g.moveTo(30, 0); g.lineTo(120, 0); g.lineTo(40, 320); g.lineTo(0, 320); g.closePath(); g.fill();
});
export const buildKitchen = (root: THREE.Object3D) => {
  const b = new Batch(), X = KIT;
  room(b, X, 6.4, 4.8, 4.3, lam("ktFloor", () => ({ map: rep(checker("ktCheck", "#f3e6cc", "#5fa89a"), 1, 1) })), lam("ktWall", () => ({ map: stripeWall("ktWallT", "#f2d27e", "#eccb72") })), lam("ktCeil", () => ({ color: "#f6f0e2" })), 1.0, false);
  const Z = CT.z0, white = lam("cWhite", () => ({ color: "#f4efe4" })), wood = lam("ktWood", () => ({ color: "#c98a52" })), cab = lam("ktCab", () => ({ color: "#5b8fd0" })), cabD = lam("ktCabD", () => ({ color: "#4a78b6" }));
  const steel = lam("ktSteel", () => ({ color: "#c9ced8" })), dark = lam("ktDark", () => ({ color: "#2a2e3e" }));
  // backsplash tiles behind the counter
  b.add(wallZ(X - 3.2, X + 3.2, CT.y, 1.9, Z + 0.01, 0.6), lam("ktTile", () => ({ map: rep(tiles("ktTileT", "#f7f3ea", 6, "rgba(120,140,170,0.6)"), 1, 1) })), undefined, false);
  // lower cabinets with doors + knobs, plinth, wooden worktop
  b.add(B(X - 3.2, 0, Z, X + 3.2, 0.1, CT.z1 - 0.06), dark, undefined, false);
  b.add(B(X - 3.2, 0.1, Z, X + 3.2, CT.y - 0.04, CT.z1 - 0.02), cab);
  for (let i = 0; i < 10; i++) { const x0 = X - 3.1 + i * 0.62; b.add(B(x0, 0.16, CT.z1 - 0.02, x0 + 0.56, CT.y - 0.1, CT.z1 + 0.005), cabD); b.add(new THREE.SphereGeometry(0.025, 10, 8), steel, At(x0 + (i % 2 ? 0.07 : 0.49), CT.y - 0.22, CT.z1 + 0.02)); }
  b.add(B(X - 3.2, CT.y - 0.04, Z, X + 3.2, CT.y, CT.z1), wood);
  // the hob: black glass slab + painted top + a slim steel trim
  b.add(B(HOB.x - HOB.w / 2 - 0.015, CT.y, HOB.z - HOB.d / 2 - 0.015, HOB.x + HOB.w / 2 + 0.015, HOB.y - 0.004, HOB.z + HOB.d / 2 + 0.015), steel);
  b.add(quad(V(HOB.x - HOB.w / 2, HOB.y, HOB.z + HOB.d / 2), V(HOB.x + HOB.w / 2, HOB.y, HOB.z + HOB.d / 2), V(HOB.x + HOB.w / 2, HOB.y, HOB.z - HOB.d / 2), V(HOB.x - HOB.w / 2, HOB.y, HOB.z - HOB.d / 2)), lam("hobM", () => ({ map: hobTex() })));
  // the face panel's body (the screen itself is live, world.ts)
  b.add(B(PANEL.x - PANEL.w / 2 - 0.04, CT.y, PANEL.z - 0.06, PANEL.x + PANEL.w / 2 + 0.04, PANEL.y1 + 0.04, PANEL.z + 0.03), dark);
  // chimney hood above
  b.add(B(X - 0.55, 2.2, Z, X + 0.59, 2.42, Z + 0.55), steel); b.add(B(X - 0.17, 2.42, Z, X + 0.21, 4.3, Z + 0.3), steel);
  // window over the sink (left) with a sunny garden view
  const view = ctex("ktView", 512, 512, (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#7db8ee"); gr.addColorStop(1, "#d9ecfa"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    g.fillStyle = "#8fc27a"; g.beginPath(); g.ellipse(250, 560, 420, 220, 0, 0, 6.283); g.fill(); g.fillStyle = "#5f9e52"; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(40 + i * 90, 380 + (i % 2) * 30, 60, 0, 6.283); g.fill(); }
    g.fillStyle = "#ffffff"; for (const [x, y] of [[120, 110], [360, 70]]) { g.beginPath(); g.ellipse(x, y, 70, 26, 0, 0, 6.283); g.fill(); g.beginPath(); g.ellipse(x + 40, y - 14, 44, 24, 0, 0, 6.283); g.fill(); } });
  const wx0 = X - 2.35, wx1 = X - 1.15;
  b.add(wallZ(wx0, wx1, 1.25, 2.3, Z + 0.02, 1.2), glow("ktViewM", "#ffffff", 1.0, view), undefined, false);
  for (const [x0, y0, x1, y1] of [[-0.06, -0.06, 1.26, 0.0], [-0.06, 1.05, 1.26, 1.11], [-0.06, -0.06, 0.0, 1.11], [1.2, -0.06, 1.26, 1.11], [0.57, 0, 0.63, 1.05]]) b.add(B(wx0 + x0, 1.25 + y0, Z, wx0 + x1, 1.25 + y1, Z + 0.07), white);
  // sink + tap under the window
  b.add(B(X - 2.1, CT.y, -2.25, X - 1.4, CT.y + 0.012, -1.85), steel); b.add(B(X - 2.04, CT.y + 0.012, -2.2, X - 1.46, CT.y + 0.014, -1.9), lam("ktSinkIn", () => ({ color: "#8f97a8" })), undefined, false);
  b.add(cyl(0.025, 0.025, 0.32, 10), steel, At(X - 1.75, CT.y, -2.3)); b.add(B(X - 1.77, CT.y + 0.3, -2.32, X - 1.73, CT.y + 0.33, -2.12), steel);
  // open shelf high on the wall with jars and a plant (fills the tall portrait wall)
  b.add(B(X - 2.6, 2.05, Z, X - 0.75, 2.09, Z + 0.28), wood); b.add(B(X + 0.85, 2.05, Z, X + 2.9, 2.09, Z + 0.28), wood);
  const jc = ["#e8604c", "#f2c43a", "#4fa8a0", "#f4efe4", "#8a6ad0"];
  for (let i = 0; i < 5; i++) { const x = X - 2.45 + i * 0.34; b.add(cyl(0.08, 0.08, 0.2 + (i % 2) * 0.06, 16), lam("jar" + i, () => ({ color: jc[i] })), At(x, 2.09, Z + 0.14)); b.add(cyl(0.085, 0.085, 0.03, 16), wood, At(x, 2.29 + (i % 2) * 0.06, Z + 0.14)); }
  for (let i = 0; i < 4; i++) { const x = X + 1.05 + i * 0.42; b.add(B(x, 2.09, Z + 0.04, x + 0.3, 2.13 + 0.04 * (i % 2), Z + 0.26), lam("plate" + (i % 2), () => ({ color: i % 2 ? "#f4efe4" : "#ffd28a" }))); }
  b.add(cyl(0.11, 0.08, 0.16, 14), lam("ktPotT", () => ({ color: "#e8604c" })), At(X + 2.55, 2.09, Z + 0.14));
  for (const [dx, dy, r] of [[0, 0.28, 0.13], [0.09, 0.36, 0.1], [-0.08, 0.38, 0.09]] as const) b.add(new THREE.SphereGeometry(r, 12, 10), lam("leafA", () => ({ color: "#4f8f3e" })), At(X + 2.55 + dx, 2.09 + dy, Z + 0.14));
  // utensil rail with hanging ladle + pans (between window and hood)
  b.add(cyl(0.012, 0.012, 1.0, 8).rotateZ(Math.PI / 2), steel, At(X - 0.65, 1.82, Z + 0.06));
  for (const [x, c] of [[-1.0, "#e8604c"], [-0.75, "#4fa8a0"]] as const) { b.add(new THREE.CylinderGeometry(0.11, 0.11, 0.025, 20).rotateX(Math.PI / 2), lam("pan" + c, () => ({ color: c })), At(X + x, 1.6, Z + 0.07)); b.add(B(X + x - 0.015, 1.7, Z + 0.06, X + x + 0.015, 1.83, Z + 0.08), dark); }
  // fridge (right)
  b.add(B(X + 1.55, 0, Z, X + 2.45, 2.0, Z + 0.72), lam("ktFridge", () => ({ color: "#9fd8c8" })));
  b.add(B(X + 1.57, 1.28, Z + 0.72, X + 2.43, 1.3, Z + 0.725), lam("ktFridgeL", () => ({ color: "#6fae9c" })), undefined, false);
  for (const [y0, y1] of [[1.38, 1.75], [0.55, 1.15]]) b.add(B(X + 1.66, y0, Z + 0.72, X + 1.7, y1, Z + 0.77), steel);
  // counter props: pasta jar (left of hob), utensil crock, cutting board with a lemon, salt + pepper (right)
  b.add(cyl(0.085, 0.085, 0.32, 18), lam("ktJar", () => ({ color: "#d9eef2", transparent: true, opacity: 0.55 })), At(X - 0.85, CT.y, -2.18));
  for (let i = 0; i < 12; i++) b.add(cyl(0.006, 0.006, 0.4, 5), lam("spag", () => ({ color: "#f2cf6a" })), At(X - 0.85 + 0.04 * Math.cos(i * 2.4), CT.y + 0.02, -2.18 + 0.04 * Math.sin(i * 2.4), 0.06 * Math.sin(i), 0, 0.06 * Math.cos(i)));
  b.add(cyl(0.08, 0.07, 0.2, 16), lam("ktCrock", () => ({ color: "#e8604c" })), At(X + 0.75, CT.y, -2.2));
  for (const [dx, a] of [[-0.02, 0.15], [0.03, -0.2], [0.0, 0.05]] as const) b.add(cyl(0.012, 0.012, 0.3, 6), wood, At(X + 0.75 + dx, CT.y + 0.1, -2.2, 0, 0, a));
  b.add(B(X + 0.95, CT.y, -2.15, X + 1.35, CT.y + 0.025, -1.85), lam("ktBoard", () => ({ color: "#e2b07a" })));
  const lem = new THREE.SphereGeometry(0.05, 14, 10); lem.scale(1.25, 1, 1); b.add(lem, lam("lemon", () => ({ color: "#f7d43a" })), At(X + 1.12, CT.y + 0.07, -2.0));
  for (const [dx, c] of [[1.43, "#f4efe4"], [1.49, "#3b3f52"]] as const) b.add(cyl(0.025, 0.022, 0.1, 10), lam("sp" + c, () => ({ color: c })), At(X + dx, CT.y, -2.25));
  // a round rug + a little stool by the fridge
  b.add(cyl(0.2, 0.2, 0.05, 20), wood, At(X + 1.3, 0.6, -1.2)); for (const a of [0, 2.1, 4.2]) b.add(cyl(0.02, 0.02, 0.6, 6), dark, At(X + 1.3 + 0.13 * Math.cos(a), 0, -1.2 + 0.13 * Math.sin(a)));
  b.build(root);
};
void stripeWall; void PANEL;
