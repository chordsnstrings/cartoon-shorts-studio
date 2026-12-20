// The place of the rally short: an indoor badminton exhibition hall (green court with white lines, a net on two posts,
// a dark sports floor, tiered stands with crowd rows (cast.ts), an LED wall, ceiling light rigs). Boxes, cylinders and painted
// lit and inked by the world ink pass. Static geometry is merged per material; the pads are a separate group (world.ts).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, jit, grassHD, rep, water, facadeHD, roofHD, cloudHD } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { COURT, SCREEN } from "./story";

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



// ======================= the hall =======================
/** court lines on green (1024 x 1792 = 5.2 x 9.2 m: the court plus nothing): sidelines, doubles + singles, short service
 *  lines, centre line, back service lines */
const courtTex = () => ctex("courtGreen", 1024, 1792, (g, r) => {
  g.fillStyle = "#3e8f62"; g.fillRect(0, 0, 1024, 1792);
  for (let i = 0; i < 1600; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,30,10,0.05)"; g.fillRect(r() * 1024, r() * 1792, 4, 4); }
  const W2 = 1024, H2 = 1792, m = 12, lw = 14, sx = (x: number) => m + (x / 5.2) * (W2 - 2 * m), sz = (z: number) => m + (z / 9.2) * (H2 - 2 * m);
  g.fillStyle = "#f6f4ec";
  const hl = (z: number) => g.fillRect(m - lw / 2, sz(z) - lw / 2, W2 - 2 * m + lw, lw), vl = (x: number, z0 = 0, z1 = 9.2) => g.fillRect(sx(x) - lw / 2, sz(z0) - lw / 2, lw, sz(z1) - sz(z0) + lw);
  hl(0); hl(9.2); vl(0); vl(5.2); vl(0.42); vl(5.2 - 0.42);
  hl(0.55); hl(9.2 - 0.55);                // doubles long service lines
  hl(4.6 - 1.45); hl(4.6 + 1.45);          // short service lines
  vl(2.6, 0, 4.6 - 1.45); vl(2.6, 4.6 + 1.45, 9.2); // centre lines
});
const floorTex = () => ctex("hallFloor", 512, 512, (g, r) => {
  g.fillStyle = "#2f4a7a"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 500; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(0,0,20,0.06)"; g.fillRect(r() * 512, r() * 512, 3, 3); }
});
/** the net: a dark mesh with see-through holes and a white top tape (512 x 128) */
const netTex = () => { const t = ctex("netMesh", 1024, 160, (g) => {
  g.clearRect(0, 0, 1024, 160);
  g.strokeStyle = "rgba(30,28,40,1)"; g.lineWidth = 3;
  for (let x = 0; x <= 1024; x += 14) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 160); g.stroke(); }
  for (let y = 0; y <= 160; y += 14) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  g.fillStyle = "#f6f4ec"; g.fillRect(0, 0, 1024, 20);
  g.fillStyle = "rgba(30,28,40,1)"; g.fillRect(0, 154, 1024, 6);
}); return t; };
/** the LED wall over the back stand: a shuttle + racket pictogram on deep blue with equaliser bars (no text) */
export const screenTex = () => ctex("ledShuttle", 1024, 410, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 410); gr.addColorStop(0, "#1b2a6b"); gr.addColorStop(1, "#3a1f6b"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 410);
  // racket
  g.save(); g.translate(430, 205); g.rotate(-0.6);
  g.strokeStyle = "#eef1f5"; g.lineWidth = 16; g.beginPath(); g.ellipse(0, -70, 62, 82, 0, 0, 6.283); g.stroke();
  g.lineWidth = 4; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * 16, -140); g.lineTo(i * 16, 0); g.stroke(); g.beginPath(); g.moveTo(-60, -70 + i * 20); g.lineTo(60, -70 + i * 20); g.stroke(); }
  g.fillStyle = "#ff7a2f"; g.fillRect(-9, 10, 18, 110); g.restore();
  // shuttle
  g.save(); g.translate(640, 170); g.rotate(0.5);
  g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(-50, -90); g.lineTo(50, -90); g.lineTo(18, 10); g.lineTo(-18, 10); g.closePath(); g.fill();
  g.fillStyle = "#ffd84a"; g.beginPath(); g.ellipse(0, 22, 22, 20, 0, 0, 6.283); g.fill(); g.restore();
  const bars = ["#ff5a8a", "#ffd84a", "#5fe0c0", "#3a8ee8"];
  for (let i = 0; i < 10; i++) { const h = 50 + ((i * 53) % 110); g.fillStyle = bars[i % 4]; g.fillRect(30 + i * 22, 390 - h, 14, h); g.fillRect(994 - i * 22 - 14, 390 - h, 14, h); }
});
export const NET = new THREE.Group();
export const buildHall = (root: THREE.Object3D) => {
  const b = new Batch(), C = COURT;
  // floor + court
  b.add(floorQ(-30, 30, -30, 30, 0, 4), lam("hallFloorM", () => ({ map: rep(floorTex(), 1, 1) })), undefined, false);
  b.add(quad(V(-C.hw, 0.01, C.L), V(C.hw, 0.01, C.L), V(C.hw, 0.01, -C.L), V(-C.hw, 0.01, -C.L), 1, 1), lam("courtM", () => ({ map: courtTex() })), undefined, false);
  // a darker run-off border round the court
  const border = lam("courtBorder", () => ({ color: "#2b6e4c" }));
  for (const s of [-1, 1]) { b.add(floorQ(-C.hw - 1.2, C.hw + 1.2, s > 0 ? C.L : -C.L - 1.4, s > 0 ? C.L + 1.4 : -C.L, 0.008, 4), border, undefined, false);
    b.add(floorQ(s > 0 ? C.hw : -C.hw - 1.2, s > 0 ? C.hw + 1.2 : -C.hw, -C.L, C.L, 0.008, 4), border, undefined, false); }
  // net posts (the net itself is its own transparent mesh)
  const postM = lam("netPost", () => ({ color: "#e8eef5" })), footM = lam("netFoot", () => ({ color: "#2b2f3a" }));
  for (const s of [-1, 1]) { b.add(cyl(0.045, 0.045, C.netH, 12), postM, At(s * (C.hw + 0.05), 0, 0)); b.add(cyl(0.2, 0.2, 0.08, 16), footM, At(s * (C.hw + 0.05), 0, 0)); }
  // ---- tiered stands: behind the robot's end (z < -6.5) and down both sides (|x| > 4.8) ----
  const step = lam("standStep", () => ({ color: "#3b3f58" })), riser = lam("standRiser", () => ({ color: "#e8483c" })), riserB = lam("standRiserB", () => ({ color: "#3a78d8" }));
  for (let k = 0; k < 5; k++) {
    const y = 0.5 + k * 0.55, z0 = -6.6 - k * 0.95;
    b.add(B(-11, 0, z0 - 0.95, 11, y, z0), step);
    b.add(B(-11, y - 0.18, z0 - 0.02, 11, y - 0.06, z0 + 0.002), k % 2 ? riserB : riser, undefined, false);
    for (const s of [-1, 1]) { const x0 = s * (4.9 + k * 0.95);
      b.add(B(Math.min(x0, x0 + s * 0.95), 0, -6.6, Math.max(x0, x0 + s * 0.95), y, 9), step);
      b.add(B(s > 0 ? x0 - 0.002 : x0 - 0.002, y - 0.18, -6.6, s > 0 ? x0 + 0.02 : x0 + 0.02, y - 0.06, 9), k % 2 ? riserB : riser, undefined, false); }
  }
  // barrier boards (blue) round the court edge of the stands
  const board = lam("adBoard", () => ({ color: "#2f5fc2" })), boardTop = lam("adBoardTop", () => ({ color: "#eef0f2" }));
  b.add(B(-4.5, 0, -6.5, 4.5, 0.75, -6.35), board); b.add(B(-4.5, 0.75, -6.5, 4.5, 0.8, -6.35), boardTop);
  for (const s of [-1, 1]) { b.add(B(s > 0 ? 4.55 : -4.7, 0, -6.4, s > 0 ? 4.7 : -4.55, 0.75, 8.5), board); }
  // ---- hall walls, LED wall, ceiling with light rigs ----
  const wall = lam("hallWall", () => ({ color: "#26304f" })), ceil = lam("hallCeil", () => ({ color: "#1c2238" }));
  b.add(wallZ(-16, 16, 0, 13, -13, 2), wall, undefined, false);
  b.add(wallX(-13, 14, 0, 13, -16, 2), wall, undefined, false);
  b.add(wallX(-13, 14, 0, 13, 16, 2, true), wall, undefined, false);
  b.add(wallZ(-16, 16, 0, 13, 14, 2, true), wall, undefined, false);
  b.add(quad(V(-16, 13, -13), V(16, 13, -13), V(16, 13, 14), V(-16, 13, 14), 8, 8), ceil, undefined, false);
  const S = SCREEN;
  b.add(B(S.x - S.w / 2 - 0.3, S.y - S.h / 2 - 0.3, S.z - 0.3, S.x + S.w / 2 + 0.3, S.y + S.h / 2 + 0.3, S.z), lam("screenFrame", () => ({ color: "#2b2f3a" })));
  b.add(quad(V(S.x - S.w / 2, S.y - S.h / 2, S.z + 0.02), V(S.x + S.w / 2, S.y - S.h / 2, S.z + 0.02), V(S.x + S.w / 2, S.y + S.h / 2, S.z + 0.02), V(S.x - S.w / 2, S.y + S.h / 2, S.z + 0.02)),
    glow("ledM", "#ffffff", 1.25, screenTex()), undefined, false);
  const lamp = glow("rigLamp", "#fff4dc", 2.4), truss = lam("truss", () => ({ color: "#4a4f60" }));
  for (const z of [-5, 0, 5]) { b.add(B(-7, 9.4, z - 0.12, 7, 9.6, z + 0.12), truss, undefined, false);
    for (let x = -6; x <= 6; x += 2) b.add(B(x - 0.35, 9.2, z - 0.25, x + 0.35, 9.4, z + 0.25), lamp, undefined, false); }
  // banners of colour on the side walls (no text)
  const ban = ["#e8483c", "#f2c43a", "#3a8ee8", "#2fa39a"];
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.add(quad(V(s * 15.95, 6, -9 + i * 3.6), V(s * 15.95, 6, -9 + i * 3.6 + 2.4), V(s * 15.95, 9, -9 + i * 3.6 + 2.4), V(s * 15.95, 9, -9 + i * 3.6)),
    lam("banner" + ((i + (s > 0 ? 1 : 0)) % 4), () => ({ color: ban[(i + (s > 0 ? 1 : 0)) % 4], side: THREE.DoubleSide })), undefined, false);
  b.build(root);
  // ---- the net mesh (transparent holes: alphaTest) ----
  const nm = new THREE.MeshLambertMaterial({ map: netTex(), alphaTest: 0.5, side: THREE.DoubleSide });
  const net = new THREE.Mesh(new THREE.PlaneGeometry(2 * C.hw + 0.1, C.netH - C.netLo), twoTone(nm));
  net.position.set(0, (C.netH + C.netLo) / 2, 0); net.layers.set(NOINK); NET.add(net); root.add(NET);
};
