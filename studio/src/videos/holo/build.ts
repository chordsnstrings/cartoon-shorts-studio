// The places of the degree short (graduation stage on a campus lawn, the student's room, the professor's office), built from
// boxes, cylinders and painted Canvas2D textures (two-tone lit, inked by the world ink pass). Static geometry is merged per
// material; moving parts (monitor picture, the pile of course books) live in world.ts.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, jit, grassHD, rep, water, facadeHD, roofHD, cloudHD } from "./paint";
import { twoTone } from "./shade";
import { ROOM, OFFICE, PDESK } from "./story";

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



// ======================= the degree short's places =======================
const plankTex = (key: string, base: string) => ctex(key, 512, 512, (g, r) => {
  for (let i = 0; i < 8; i++) { g.fillStyle = jit(r, base, 0.04, 3, 0.06); g.fillRect(0, i * 64, 512, 64); g.fillStyle = "rgba(60,36,30,0.55)"; g.fillRect(0, i * 64, 512, 3);
    const off = (i * 197) % 512; g.fillRect(off, i * 64, 3, 64); }
});
const stripeWall = (key: string, a: string, c: string) => ctex(key, 512, 512, (g) => { g.fillStyle = a; g.fillRect(0, 0, 512, 512); g.fillStyle = c; for (let i = 0; i < 4; i++) g.fillRect(i * 128, 0, 64, 512); });
/** his room (x 800): warm floor, sage wall, a window with daylight, a shelf with a surfboard-less bit of clutter, string
 *  lights, two abstract posters, bed corner, beanbag, the desk with keyboard + mug + the big monitor */
export const buildRoom = (root: THREE.Object3D) => {
  const b = new Batch(), X = ROOM;
  room(b, X, 6.4, 7, 4.3, lam("rmFloor", () => ({ map: rep(plankTex("rmPlank", "#d9b98e"), 1, 1) })), lam("rmWall", () => ({ map: stripeWall("rmWallT", "#e6bf96", "#dfb286") })), lam("rmCeil", () => ({ color: "#f3eee4" })), 1.6);
  const Z = -3.5, white = lam("cWhite", () => ({ color: "#f4efe4" })), wood = lam("shelfW", () => ({ color: "#a8693c" }));
  b.add(B(X - 1.9, 0, -2.4, X + 1.9, 0.012, 0.6), lam("rugR", () => ({ color: "#66689c" })), undefined, false);
  // window (left) with a little city-hill view
  const view = ctex("rmView", 512, 512, (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#7db8ee"); gr.addColorStop(1, "#d9ecfa"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    g.fillStyle = "#8fb37a"; g.beginPath(); g.ellipse(150, 520, 330, 190, 0, 0, 6.283); g.fill(); const c = ["#f2d7b0", "#e8a08a", "#b9d3e8", "#f4efe4", "#e3c46a"]; for (let i = 0; i < 7; i++) { g.fillStyle = c[i % 5]; g.fillRect(i * 76, 330 - (i % 3) * 36, 66, 300); g.fillStyle = "#5a6a88"; for (let j = 0; j < 3; j++) { g.fillRect(i * 76 + 12, 350 - (i % 3) * 36 + j * 50, 14, 24); g.fillRect(i * 76 + 40, 350 - (i % 3) * 36 + j * 50, 14, 24); } } });
  b.add(wallZ(X - 2.5, X - 1.1, 1.2, 2.5, Z + 0.02, 1.4), glow("rmViewM", "#ffffff", 1.0, (() => { const t = view.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1.4 / 1.3); t.needsUpdate = true; return t; })()), undefined, false);
  for (const [x0, y0, x1, y1] of [[-2.58, 1.12, -1.02, 1.2], [-2.58, 2.5, -1.02, 2.58], [-2.58, 1.12, -2.5, 2.58], [-1.1, 1.12, -1.02, 2.58], [-1.83, 1.2, -1.77, 2.5], [-2.5, 1.82, -1.1, 1.88]]) b.add(B(X + x0, y0, Z, X + x1, y1, Z + 0.07), white);
  // posters (abstract, no letters)
  const poster = (key: string, cols: string[]) => lam(key, () => ({ map: ctex(key, 256, 360, (g) => { g.fillStyle = cols[0]; g.fillRect(0, 0, 256, 360); g.fillStyle = cols[1]; g.beginPath(); g.arc(128, 150, 80, 0, 6.283); g.fill(); g.fillStyle = cols[2]; g.beginPath(); g.moveTo(0, 360); g.lineTo(90, 200); g.lineTo(160, 290); g.lineTo(256, 180); g.lineTo(256, 360); g.closePath(); g.fill(); g.strokeStyle = "#241726"; g.lineWidth = 14; g.strokeRect(0, 0, 256, 360); }) }));
  const pq = (x0: number, x1: number, y0: number, y1: number) => quad(V(X + x0, y0, Z + 0.02), V(X + x1, y0, Z + 0.02), V(X + x1, y1, Z + 0.02), V(X + x0, y1, Z + 0.02));
  b.add(pq(-0.62, 0.02, 1.75, 2.6), poster("posterA", ["#3d4f7c", "#ffd166", "#e8604c"]), undefined, false);
  b.add(pq(0.25, 0.85, 1.9, 2.7), poster("posterB", ["#f7e6c4", "#e8604c", "#4fa8a0"]), undefined, false);
  // bookshelf on the right (with still-wrapped books, plant, lamp)
  for (const y of [1.2, 1.75, 2.3]) b.add(B(X + 1.25, y, Z, X + 2.85, y + 0.05, Z + 0.32), wood);
  const bc = ["#e8604c", "#3f7fbf", "#f2c43a", "#4fa8a0", "#7a5ac8", "#f4efe4"];
  for (let j = 0; j < 3; j++) { let x = 1.33; for (let i = 0; x < 2.45 - (j % 2) * 0.3; i++) { const w = 0.07 + ((i * 7 + j * 3) % 4) * 0.015, h = 0.3 + ((i * 5 + j) % 3) * 0.045; b.add(B(X + x, 1.25 + j * 0.55, Z + 0.04, X + x + w, 1.25 + j * 0.55 + h, Z + 0.26), lam("bk" + ((i + j * 2) % 6), () => ({ color: bc[(i + j * 2) % 6] }))); x += w + 0.008; } }
  // string lights along the top of the wall
  for (let i = 0; i < 22; i++) b.add(new THREE.SphereGeometry(0.035, 8, 6), glow("bulb", "#ffe0a0", 2.0), At(X - 3.1 + i * 0.295, 3.2 - 0.22 * Math.abs(Math.sin(i * 0.4)), Z + 0.08), false);
  // paper lanterns hanging from the ceiling + a wall shelf with plants fill the tall portrait wall
  for (const [lx, ly, lz, lr, c] of [[-1.5, 3.25, -2.2, 0.3, "#ffd28a"], [0.95, 3.4, -2.6, 0.24, "#ffb98a"], [1.9, 3.1, -2.0, 0.2, "#ffd28a"]] as const) { const g = new THREE.SphereGeometry(lr, 20, 14); g.scale(1, 0.86, 1); b.add(g, glow("lant" + c, c, 1.12), At(X + lx, ly, lz), false); b.add(cyl(0.008, 0.008, 4.3 - ly, 5), lam("monBlack", () => ({ color: "#22252e" })), At(X + lx, ly, lz)); }
  // bed corner (left) + beanbag (right)
  b.add(B(X - 3.1, 0, -3.4, X - 1.55, 0.45, -1.3), white); b.add(B(X - 3.1, 0.45, -2.75, X - 1.53, 0.58, -1.28), lam("duvet", () => ({ color: "#5b7fc4" }))); b.add(B(X - 2.9, 0.45, -3.3, X - 1.8, 0.66, -2.85), lam("pillow", () => ({ color: "#f7efe2" })));
  const bag = new THREE.SphereGeometry(0.55, 20, 14); bag.scale(1.1, 0.72, 1); b.add(bag, lam("bean", () => ({ color: "#e8604c" })), At(X + 2.2, 0.36, -1.9));
  // low side table with a lamp at the back, a laundry heap by the bed (a lazy morning)
  b.add(B(X - 1.35, 0, -3.35, X - 0.75, 0.55, -2.85), wood); b.add(cyl(0.09, 0.09, 0.03, 16), white, At(X - 1.05, 0.55, -3.1)); b.add(cyl(0.02, 0.02, 0.3, 8), white, At(X - 1.05, 0.58, -3.1)); b.add(cyl(0.2, 0.12, 0.26, 18), glow("shadeL", "#ffe6b0", 1.15), At(X - 1.05, 0.85, -3.1), false);
  for (const [x, z, r, c] of [[-1.5, -1.0, 0.2, "#e8604c"], [-1.72, -1.12, 0.17, "#f4efe4"], [-1.42, -1.2, 0.16, "#8a6ad0"]] as const) { const g = new THREE.SphereGeometry(r, 16, 10); g.scale(1.25, 0.6, 1); b.add(g, lam("lndr" + c, () => ({ color: c })), At(X + x, 0.1, z)); }
  b.build(root);
};

/** the professor's office (x 1600): wood floor, green wall, two walls of books, an arched window, a globe, a desk with a lamp */
export const buildOffice = (root: THREE.Object3D) => {
  const b = new Batch(), X = OFFICE, Z = -2.6;
  room(b, X, 5.4, 5.2, 4.3, lam("ofFloor", () => ({ map: rep(plankTex("ofPlank", "#a8693c"), 1, 1) })), lam("ofWall", () => ({ map: stripeWall("ofWallT", "#7d8fb8", "#7486b0") })), lam("rmCeil", () => ({ color: "#f3eee4" })), 1.6, false);
  const wood = lam("ofWood", () => ({ color: "#8a5230" })), white = lam("cWhite", () => ({ color: "#f4efe4" }));
  const bc = ["#c8443c", "#3f6fb5", "#e0b040", "#3f8a78", "#7a4a8c", "#efe4cc", "#d9804a"];
  const shelf = (x0: number, x1: number) => {
    b.add(B(X + x0, 0, Z, X + x1, 2.75, Z + 0.04), lam("ofWoodD", () => ({ color: "#5f3826" })));
    for (const x of [x0, x1 - 0.05]) b.add(B(X + x, 0, Z, X + x + 0.05, 2.75, Z + 0.36), wood);
    for (let j = 0; j < 6; j++) { const y = 0.1 + j * 0.52; b.add(B(X + x0, y, Z, X + x1, y + 0.05, Z + 0.36), wood); if (j === 5) break;
      let x = x0 + 0.08; for (let i = 0; x < x1 - 0.16; i++) { const k = (i * 11 + j * 5 + Math.round(x0 * 10) + 260) % 13; const w = 0.06 + (k % 4) * 0.014, h = 0.3 + (k % 3) * 0.05; if (k === 6) { x += 0.1; continue; } b.add(B(X + x, y + 0.05, Z + 0.06, X + x + w, y + 0.05 + h, Z + 0.3), lam("obk" + (k % 7), () => ({ color: bc[k % 7] }))); x += w + 0.007; } }
  };
  shelf(-2.6, -0.5); shelf(1.35, 2.65);
  // window between the shelves
  b.add(quad(V(X - 0.3, 1.1, Z + 0.02), V(X + 1.15, 1.1, Z + 0.02), V(X + 1.15, 2.6, Z + 0.02), V(X - 0.3, 2.6, Z + 0.02)), glow("ofView", "#ffffff", 1.0, ctex("ofViewT", 512, 512, (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#8cc2f0"); gr.addColorStop(1, "#e4f1fb"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); g.fillStyle = "#6aa84a"; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(40 + i * 75, 450 + (i % 2) * 24, 80, 0, 6.283); g.fill(); } g.fillStyle = "#4f8f3e"; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(80 + i * 80, 510, 70, 0, 6.283); g.fill(); } })), undefined, false);
  for (const [x0, y0, x1, y1] of [[-0.38, 1.02, 1.23, 1.1], [-0.38, 2.6, 1.23, 2.68], [-0.38, 1.02, -0.3, 2.68], [1.15, 1.02, 1.23, 2.68], [0.4, 1.1, 0.45, 2.6], [-0.3, 1.85, 1.15, 1.9]]) b.add(B(X + x0, y0, Z, X + x1, y1, Z + 0.08), white);
  b.add(B(X - 1.8, 0, -1.6, X + 1.9, 0.012, 1.2), lam("ofRug", () => ({ color: "#4f7f86" })), undefined, false);
  const d = PDESK;
  b.add(B(X + d.x0, d.y - 0.07, d.z0, X + d.x1, d.y, d.z1), wood); b.add(B(X + d.x0 + 0.06, 0, d.z0 + 0.05, X + d.x1 - 0.06, d.y - 0.07, d.z1 - 0.05), lam("ofDeskP", () => ({ color: "#a3643a" })));
  for (const x of [0.0, 0.6, 1.2]) b.add(B(X + x, 0.2, d.z1 - 0.05, X + x + 0.45, 0.68, d.z1 - 0.03), wood);
  // framed prints high on the wall + a hanging lamp
  for (const [x0, y0, w, h, c] of [[-0.25, 2.95, 0.5, 0.62, "#e8c46a"], [0.5, 2.95, 0.5, 0.62, "#c8705a"]] as const) { b.add(B(X + x0, y0, Z, X + x0 + w, y0 + h, Z + 0.05), wood); b.add(B(X + x0 + 0.05, y0 + 0.05, Z + 0.05, X + x0 + w - 0.05, y0 + h - 0.05, Z + 0.06), lam("prt" + c, () => ({ color: c }))); b.add(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 24).rotateX(Math.PI / 2), white, At(X + x0 + w / 2, y0 + h / 2, Z + 0.07)); }
  // marked papers pile + globe on the desk
  for (let i = 0; i < 6; i++) b.add(B(X + 1.22 + (i % 2) * 0.015, d.y + i * 0.018, -0.98, X + 1.46 + (i % 2) * 0.015, d.y + 0.015 + i * 0.018, -0.74), white);
  b.add(cyl(0.09, 0.06, 0.03, 14), wood, At(X + 1.55, d.y, -1.02)); b.add(cyl(0.012, 0.012, 0.08, 6), wood, At(X + 1.55, d.y + 0.03, -1.02));
  b.add(new THREE.SphereGeometry(0.13, 20, 14), lam("globe", () => ({ map: ctex("globeT", 512, 256, (g) => { g.fillStyle = "#4f9ad0"; g.fillRect(0, 0, 512, 256); g.fillStyle = "#7fb85a"; for (const [x, y, rx, ry] of [[100, 90, 46, 40], [130, 170, 26, 44], [280, 80, 60, 34], [270, 150, 34, 46], [420, 100, 60, 40], [440, 190, 30, 20]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0.3, 0, 6.283); g.fill(); } }) })), At(X + 1.55, d.y + 0.23, -1.02));
  b.build(root);
};
void facadeHD; void roofHD; void grassHD;
