// The places of the flip short: a big white robot test hall (concrete floor, two blue foam pads, standing desks along
// the back wall, ceiling light panels) and a cosy living room. Boxes, cylinders and painted Canvas2D textures, two-tone
// lit and inked by the world ink pass. Static geometry is merged per material; the pads are a separate group (world.ts).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, jit, grassHD, rep, water, facadeHD, roofHD, cloudHD } from "./paint";
import { twoTone } from "./shade";
import { HALL, DESK_Z, DESK_H, DESKS, PADS, LIV, SOFA, TABLE, STACK } from "./story";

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

// ======================= the test hall =======================
const hallFloor = () => ctex("hallConcrete", 512, 512, (g, r) => {
  g.fillStyle = "#bdbab3"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 30; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(40,30,40,0.05)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 40 + r() * 90, 20 + r() * 50, r() * 3, 0, 6.283); g.fill(); }
  for (let i = 0; i < 500; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.06)"; g.fillRect(r() * 512, r() * 512, 3, 3); }
  g.strokeStyle = "rgba(60,50,60,0.4)"; g.lineWidth = 3; g.strokeRect(0, 0, 512, 512);
});
const panelTex = () => ctex("hallPanel", 512, 512, (g, r) => {
  g.fillStyle = "#eeece6"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 30; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 60, 40, r() * 3, 0, 6.283); g.fill(); }
  g.fillStyle = "#8fa3b8"; g.fillRect(0, 400, 512, 112); g.fillStyle = "#6f8298"; g.fillRect(0, 396, 512, 8);
  g.strokeStyle = "rgba(60,50,60,0.35)"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 2); g.lineTo(512, 2); g.moveTo(2, 0); g.lineTo(2, 400); g.stroke();
});
const monTex = (key: string, c1: string, c2: string) => ctex(key, 256, 160, (g) => {
  g.fillStyle = "#1d2432"; g.fillRect(0, 0, 256, 160);
  g.fillStyle = c1; g.fillRect(16, 18, 140, 70); g.fillStyle = c2; g.fillRect(170, 18, 70, 124);
  g.fillStyle = "rgba(255,255,255,0.5)"; for (let y = 102; y < 140; y += 14) g.fillRect(16, y, 120, 6);
});
export const PAD_GROUP = new THREE.Group();
export const buildHall = (root: THREE.Object3D) => {
  const b = new Batch();
  const { x0, x1, z0, z1, h } = HALL;
  b.add(floorQ(x0, x1, z0, z1, 0, 4), lam("hallFloorM", () => ({ map: rep(hallFloor(), 1, 1) })), undefined, false);
  const wall = lam("hallWallM", () => ({ map: rep(panelTex(), 1, 1) }));
  b.add(wallZ(x0, x1, 0, h, z0, 3), wall, undefined, false);
  b.add(wallX(z0, z1, 0, h, x0, 3), wall, undefined, false);
  b.add(wallX(z0, z1, 0, h, x1, 3, true), wall, undefined, false);
  b.add(wallZ(x0, x1, 0, h, z1, 3, true), wall, undefined, false);
  b.add(quad(V(x0, h, z0), V(x1, h, z0), V(x1, h, z1), V(x0, h, z1), 10, 7), lam("hallCeilM", () => ({ color: "#e6e4de" })), undefined, false);
  // ceiling light panels (bloom) in rows + dark rails
  const lamp = glow("hallLamp", "#fff6e6", 1.7), rail = lam("hallRail", () => ({ color: "#5a5f6c" }));
  for (let x = -7.5; x <= 7.6; x += 3) for (let z = -6; z <= 5; z += 2.6) b.add(B(x - 0.7, h - 0.06, z - 0.25, x + 0.7, h - 0.02, z + 0.25), lamp, undefined, false);
  for (let z = -6; z <= 5; z += 2.6) b.add(B(x0, h - 0.5, z - 0.05, x1, h - 0.4, z + 0.05), rail, undefined, false);
  // standing desks along the back wall: top, two legs, a monitor, a mug; office chairs pushed in
  const top = lam("deskTop", () => ({ color: "#f2ede2" })), leg = lam("deskLeg", () => ({ color: "#3a3f4c" })), mon = lam("monBack", () => ({ color: "#2b2f3a" }));
  const mons = [monTex("mon1", "#5fc7a8", "#f2c43a"), monTex("mon2", "#5a8fc2", "#e85d75"), monTex("mon3", "#f2a03a", "#5fc7a8")];
  DESKS.forEach((dx, i) => {
    b.add(B(dx - 0.9, DESK_H - 0.05, DESK_Z - 0.4, dx + 0.9, DESK_H, DESK_Z + 0.4), top);
    for (const s of [-1, 1]) { b.add(B(dx + s * 0.78 - 0.04, 0, DESK_Z - 0.04, dx + s * 0.78 + 0.04, DESK_H - 0.05, DESK_Z + 0.04), leg); b.add(B(dx + s * 0.78 - 0.04, 0, DESK_Z - 0.35, dx + s * 0.78 + 0.04, 0.04, DESK_Z + 0.35), leg); }
    b.add(B(dx - 0.42, DESK_H + 0.12, DESK_Z - 0.32, dx + 0.42, DESK_H + 0.62, DESK_Z - 0.28), mon);
    b.add(quad(V(dx - 0.39, DESK_H + 0.15, DESK_Z - 0.275), V(dx + 0.39, DESK_H + 0.15, DESK_Z - 0.275), V(dx + 0.39, DESK_H + 0.59, DESK_Z - 0.275), V(dx - 0.39, DESK_H + 0.59, DESK_Z - 0.275)), glow("monS" + (i % 3), "#ffffff", 1.05, mons[i % 3]), undefined, false);
    b.add(B(dx - 0.04, DESK_H, DESK_Z - 0.32, dx + 0.04, DESK_H + 0.14, DESK_Z - 0.26), mon);
    b.add(cyl(0.045, 0.045, 0.1, 12), lam("mug" + (i % 2), () => ({ color: i % 2 ? "#e85d75" : "#f2c43a" })), At(dx + 0.6, DESK_H, DESK_Z + 0.1));
  });
  // shelves with robot parts boxes on the left wall, a tool cart, a plant
  const shelf = lam("shelf", () => ({ color: "#5a5f6c" }));
  for (const y of [0.4, 1.2, 2.0]) b.add(B(x0 + 0.02, y, -3.5, x0 + 0.62, y + 0.05, 1.5), shelf);
  const boxC = ["#d9a45a", "#5a8fc2", "#e8833a", "#5fc7a8"];
  for (let i = 0; i < 9; i++) { const y = [0.45, 1.25, 2.05][i % 3], z = -3.2 + Math.floor(i / 3) * 1.5; b.add(B(x0 + 0.08, y, z, x0 + 0.56, y + 0.38, z + 0.7), lam("box" + (i % 4), () => ({ color: boxC[i % 4] }))); }
  b.add(cyl(0.22, 0.18, 0.4, 16), lam("pot", () => ({ color: "#c96a3a" })), At(x1 - 1.0, 0, DESK_Z + 0.2));
  for (let i = 0; i < 6; i++) b.add(new THREE.SphereGeometry(0.22, 10, 8), lam("leafB", () => ({ color: "#5aa04a" })), At(x1 - 1.0 + 0.12 * Math.cos(i * 1.3), 0.6 + 0.16 * i, DESK_Z + 0.2 + 0.12 * Math.sin(i * 1.3)));
  // a big roll-up door on the right wall (grey slats)
  b.add(B(x1 - 0.06, 0, -1.0, x1, 3.6, 3.0), lam("rollDoor", () => ({ color: "#9aa3b2" })));
  for (let y = 0.3; y < 3.6; y += 0.3) b.add(B(x1 - 0.09, y, -1.0, x1 - 0.06, y + 0.04, 3.0), lam("rollSlat", () => ({ color: "#7d8696" })), undefined, false);
  b.build(root);
  // the two blue foam pads (own group so world.ts can hide them for the 2025 jog)
  const pb = new Batch(), foam = lam("foam", () => ({ color: "#3a78d8" })), foamTop = lam("foamTop", () => ({ color: "#4a8ae8" }));
  for (const [px, pz] of PADS) { pb.add(B(px - 0.6, 0, pz - 0.75, px + 0.6, 0.14, pz + 0.75), foam); pb.add(B(px - 0.55, 0.14, pz - 0.7, px + 0.55, 0.15, pz + 0.7), foamTop); }
  pb.build(PAD_GROUP); root.add(PAD_GROUP);
};

// ======================= the living room =======================
const woodFloor = () => ctex("woodFloor", 512, 512, (g, r) => {
  for (let i = 0; i < 8; i++) { g.fillStyle = jit(r, "#b98a5a", 0.06, 4, 0.1); g.fillRect(0, i * 64, 512, 64); g.fillStyle = "rgba(60,36,24,0.7)"; g.fillRect(0, i * 64, 512, 3); g.fillRect(((i * 211) % 512), i * 64, 3, 64); }
});
const rugTex = () => ctex("rug", 512, 512, (g, r) => {
  g.fillStyle = "#3f8f8a"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#f2c43a"; g.lineWidth = 18; g.strokeRect(30, 30, 452, 452);
  g.strokeStyle = "#e9dcc0"; g.lineWidth = 8; g.strokeRect(62, 62, 388, 388);
  for (let i = 0; i < 300; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)"; g.fillRect(r() * 512, r() * 512, 4, 4); }
});
const gardenTex = () => ctex("gardenWin", 1024, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#6aa0e0"); gr.addColorStop(1, "#d4e6f6"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = "#7fb85a"; g.fillRect(0, 360, 1024, 152);
  const cols = ["#4f8f3e", "#6aa84a", "#3f7a3a"];
  for (let i = 0; i < 9; i++) { g.fillStyle = cols[i % 3]; g.beginPath(); g.ellipse(60 + i * 120, 330 - (i % 2) * 30, 90, 110, 0, 0, 6.283); g.fill(); }
  g.fillStyle = "#f4efe4"; for (let x = 0; x <= 1024; x += 512) g.fillRect(x - 12, 0, 24, 512); g.fillRect(0, 0, 1024, 20); g.fillRect(0, 492, 1024, 20); g.fillRect(0, 246, 1024, 18);
});
const artTex = (key: string, a: string, c: string, d: string) => ctex(key, 256, 320, (g) => {
  g.fillStyle = "#f6efe0"; g.fillRect(0, 0, 256, 320);
  g.fillStyle = a; g.beginPath(); g.arc(90, 120, 60, 0, 6.283); g.fill();
  g.fillStyle = c; g.fillRect(120, 150, 100, 120);
  g.fillStyle = d; g.beginPath(); g.moveTo(30, 290); g.lineTo(140, 190); g.lineTo(220, 290); g.fill();
  g.strokeStyle = "#5a3b2a"; g.lineWidth = 22; g.strokeRect(0, 0, 256, 320);
});
export const buildLiving = (root: THREE.Object3D) => {
  const b = new Batch();
  const X = LIV.x, { w, d, h } = LIV, zb = -d / 2;
  room(b, X, w, d, h, lam("lvFloor", () => ({ map: rep(woodFloor(), 1, 1) })), lam("lvWall", () => ({ map: paintWall("lvWallT", "#efe0bf") })), lam("lvCeil", () => ({ color: "#f6f1e6" })), 0.9);
  const trim = lam("trim", () => ({ color: "#f4efe4" })), wood = lam("tableWood", () => ({ color: "#b98a5a" })), dark = lam("monBlack", () => ({ color: "#22252e" }));
  b.add(B(X - w / 2, 0, zb, X + w / 2, 0.1, zb + 0.02), trim);
  // big window on the back wall (right of the robot) with curtains
  const wx0 = X + 1.0, wx1 = X + 3.1, wy0 = 0.9, wy1 = 2.2;
  b.add(quad(V(wx0, wy0, zb + 0.012), V(wx1, wy0, zb + 0.012), V(wx1, wy1, zb + 0.012), V(wx0, wy1, zb + 0.012)), glow("lvWin", "#ffffff", 1.05, gardenTex()), undefined, false);
  b.add(B(wx0 - 0.08, wy0 - 0.1, zb, wx1 + 0.08, wy0, zb + 0.12), trim); b.add(B(wx0 - 0.08, wy1, zb, wx1 + 0.08, wy1 + 0.08, zb + 0.06), trim);
  b.add(B(wx0 - 0.08, wy0, zb, wx0, wy1, zb + 0.06), trim); b.add(B(wx1, wy0, zb, wx1 + 0.08, wy1, zb + 0.06), trim);
  const cur = lam("curtain", () => ({ color: "#5a7ac9" }));
  for (const cx of [wx0 - 0.25, wx1 + 0.25]) for (let i = 0; i < 3; i++) b.add(cyl(0.07, 0.07, 2.35, 10), cur, At(cx - 0.1 + i * 0.1, 0.05, zb + 0.12 + (i % 2) * 0.03));
  // sofa on the left
  const fab = lam("sofaFab", () => ({ color: "#d9734e" })), fab2 = lam("sofaCush", () => ({ color: "#e88a62" }));
  const [sx, , sz] = SOFA, sw = 2.1;
  b.add(B(sx - sw / 2, 0.08, sz - 0.42, sx + sw / 2, 0.3, sz + 0.42), fab);
  for (let i = 0; i < 2; i++) b.add(B(sx - sw / 2 + 0.18 + i * 0.88, 0.3, sz - 0.25, sx - sw / 2 + 0.18 + (i + 1) * 0.88 - 0.03, 0.46, sz + 0.42), fab2);
  b.add(B(sx - sw / 2, 0.3, sz - 0.42, sx + sw / 2, 0.95, sz - 0.2), fab);
  for (const s of [-1, 1]) b.add(B(sx + s * sw / 2 - (s > 0 ? 0.18 : 0), 0.08, sz - 0.42, sx + s * sw / 2 + (s < 0 ? 0.18 : 0), 0.66, sz + 0.42), fab);
  b.add(B(sx - 0.82, 0.42, sz - 0.2, sx - 0.42, 0.78, sz - 0.08), lam("pillowY", () => ({ color: "#f2c43a" })));
  // rug + low coffee table with a stack of folded tees (STACK) and a mug
  const [tx, , tz] = TABLE;
  b.add(B(tx - 1.5, 0, tz - 1.2, tx + 1.5, 0.01, tz + 1.3), lam("rugM", () => ({ map: rugTex() })), undefined, false);
  b.add(B(tx - 0.7, 0.42, tz - 0.35, tx + 0.7, 0.47, tz + 0.35), wood);
  for (const [dx, dz] of [[-0.64, -0.3], [0.64, -0.3], [-0.64, 0.3], [0.64, 0.3]]) b.add(B(tx + dx - 0.03, 0, tz + dz - 0.03, tx + dx + 0.03, 0.42, tz + dz + 0.03), wood);
  const tees = ["#e85d75", "#f2c43a", "#5a8fc2"];
  tees.forEach((c, i) => b.add(B(STACK[0] - 0.17, STACK[1] + i * 0.05, STACK[2] - 0.13, STACK[0] + 0.17, STACK[1] + (i + 1) * 0.05 - 0.005, STACK[2] + 0.13), lam("tee" + i, () => ({ color: c }))));
  b.add(cyl(0.045, 0.045, 0.1, 12), lam("mug0", () => ({ color: "#f2c43a" })), At(tx - 0.45, 0.47, tz + 0.1));
  // shelf + plant + framed art behind the robot, floor lamp on the right
  b.add(B(X - 0.9, 0, zb + 0.02, X + 0.5, 0.9, zb + 0.42), wood);
  b.add(B(X - 0.85, 0.45, zb + 0.4, X + 0.45, 0.48, zb + 0.43), trim);
  b.add(cyl(0.12, 0.1, 0.22, 12), lam("pot", () => ({ color: "#c96a3a" })), At(X - 0.6, 0.9, zb + 0.22));
  for (let i = 0; i < 5; i++) b.add(new THREE.SphereGeometry(0.13, 10, 8), lam("leafB", () => ({ color: "#5aa04a" })), At(X - 0.6 + 0.08 * Math.cos(i * 1.4), 1.18 + 0.07 * i, zb + 0.22 + 0.08 * Math.sin(i * 1.4)));
  b.add(B(X + 0.1, 0.9, zb + 0.1, X + 0.35, 1.2, zb + 0.32), lam("books", () => ({ color: "#4f9a6e" })));
  b.add(quad(V(X - 0.75, 1.45, zb + 0.015), V(X - 0.15, 1.45, zb + 0.015), V(X - 0.15, 2.2, zb + 0.015), V(X - 0.75, 2.2, zb + 0.015)), lam("lvArtM", () => ({ map: artTex("lvArt", "#f2c43a", "#9ac8e8", "#4f9a6e") })));
  b.add(cyl(0.16, 0.16, 0.03, 16), dark, At(X + 3.0, 0, zb + 0.8)); b.add(cyl(0.02, 0.02, 1.5, 8), dark, At(X + 3.0, 0, zb + 0.8));
  b.add(cyl(0.16, 0.24, 0.3, 16), lam("shade", () => ({ color: "#f6e7c4" })), At(X + 3.0, 1.45, zb + 0.8));
  b.add(cyl(0.25, 0.1, 0.16, 16), glow("lvLamp", "#fff2d0", 1.5), At(X, h - 0.18, -0.6), false);
  b.build(root);
};
