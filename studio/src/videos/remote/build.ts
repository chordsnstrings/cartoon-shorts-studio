// The places of the remote short (living room + cloud island); helpers from the outage short (phone store + back office); helpers from the floppy-disk short, built from boxes, cylinders and painted Canvas2D textures (two-tone lit, inked by
// the world ink pass): airport, control room, US flight map, highway.
// Static geometry is merged per material; moving parts (planes, truck, screens, the floppy) live in world.ts.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, jit, grassHD, rep, water, facadeHD, roofHD, cloudHD } from "./paint";
import { twoTone } from "./shade";
import { ROOM, COUCH, TV, CLOCK, TABLE_R, TABLE_L, HUB, ROUTER, SPEAKER, ISLAND, HOUSE } from "./story";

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


// ======================= the remote short's places =======================
const plankTex = () => ctex("lvPlank", 512, 512, (g, r) => {
  for (let i = 0; i < 8; i++) { g.fillStyle = jit(r, "#c89a6a", 0.04, 3, 0.06); g.fillRect(0, i * 64, 512, 64); g.fillStyle = "rgba(60,36,30,0.55)"; g.fillRect(0, i * 64, 512, 3);
    const off = (i * 197) % 512; g.fillRect(off, i * 64, 3, 64); }
});
const fabric = (key: string, base: string) => ctex(key, 256, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"; g.fillRect(r() * 256, r() * 256, 3, 3); }
});
const rugTex = () => ctex("lvRug", 512, 512, (g) => {
  g.fillStyle = "#e9b9a0"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#c97a62"; g.lineWidth = 18; g.strokeRect(30, 30, 452, 452);
  g.strokeStyle = "#f6dccb"; g.lineWidth = 8; g.strokeRect(62, 62, 388, 388);
});
const frameArt = (key: string, cols: string[]) => lam(key, () => ({ map: ctex(key, 320, 256, (g) => {
  g.fillStyle = cols[0]; g.fillRect(0, 0, 320, 256);
  g.fillStyle = cols[1]; g.beginPath(); g.moveTo(0, 256); g.lineTo(120, 110); g.lineTo(200, 190); g.lineTo(250, 140); g.lineTo(320, 256); g.closePath(); g.fill();
  g.fillStyle = cols[2]; g.beginPath(); g.arc(240, 70, 34, 0, 6.283); g.fill();
  g.strokeStyle = "#5a3b2a"; g.lineWidth = 18; g.strokeRect(0, 0, 320, 256);
}) }));

/** the living room (x 800): warm planks + rug, soft green walls, a big mustard couch against the back wall, a coffee table,
 *  side tables (right: the hub + the wifi router; left: lamp + smart speaker), the TV on a low stand on the front wall with
 *  the wall clock beside it (hands in world.ts), framed art, plants */
export const buildLiving = (root: THREE.Object3D) => {
  const b = new Batch();
  const X = ROOM;
  room(b, X, 7, 7, 3.0, lam("lvFloor", () => ({ map: rep(plankTex(), 1, 1) })), lam("lvWall", () => ({ map: paintWall("lvWallT", "#a9cdb4") })), lam("lvCeil", () => ({ color: "#f2efe8" })), 1.6);
  b.add(B(X - 1.9, 0, -2.3, X + 1.9, 0.012, 0.9), lam("lvRugM", () => ({ map: rugTex() })), undefined, false);
  // skirting board
  const skirt = lam("skirt", () => ({ color: "#f4f1ea" }));
  b.add(B(X - 3.5, 0, -3.5, X + 3.5, 0.1, -3.47), skirt, undefined, false);
  b.add(B(X - 3.5, 0, 3.47, X + 3.5, 0.1, 3.5), skirt, undefined, false);
  // ---- the couch ----
  const c = COUCH, cf = lam("couch", () => ({ map: fabric("couchT", "#e0a63a") })), cush = lam("cushion", () => ({ map: fabric("cushT", "#ecb64e") }));
  b.add(B(c.x0, 0.08, c.z0, c.x1, c.seat - 0.12, c.z1), cf);                         // base
  b.add(B(c.x0 + 0.22, c.seat - 0.12, c.z0 + 0.25, X - 0.01, c.seat, c.z1), cush);       // seat cushions
  b.add(B(X + 0.01, c.seat - 0.12, c.z0 + 0.25, c.x1 - 0.22, c.seat, c.z1), cush);
  b.add(B(c.x0 + 0.05, 0.08, c.z0, c.x1 - 0.05, 1.0, c.z0 + 0.25), cf);                 // back
  for (const ax of [c.x0, c.x1 - 0.22]) b.add(B(ax, 0.08, c.z0, ax + 0.22, 0.68, c.z1), cf); // arms
  for (const [lx, lz] of [[c.x0 + 0.1, c.z1 - 0.1], [c.x1 - 0.1, c.z1 - 0.1], [c.x0 + 0.1, c.z0 + 0.1], [c.x1 - 0.1, c.z0 + 0.1]]) b.add(cyl(0.035, 0.03, 0.08, 8), lam("legDark", () => ({ color: "#4a3428" })), At(lx, 0, lz));
  // throw pillows
  const pil = [lam("pilA", () => ({ color: "#3d6f8f" })), lam("pilB", () => ({ color: "#e8604c" }))];
  { const g = new THREE.BoxGeometry(0.42, 0.38, 0.14); b.add(g, pil[0], At(c.x0 + 0.42, c.seat + 0.2, c.z0 + 0.34, -0.25, 0.3, 0.1)); b.add(g, pil[1], At(c.x1 - 0.42, c.seat + 0.2, c.z0 + 0.34, -0.25, -0.3, -0.1)); }
  // ---- coffee table (low, in front of the couch) with a bowl of popcorn ----
  const wood = lam("lvWood", () => ({ color: "#b98654" })), white = lam("lvWhite", () => ({ color: "#f4f1ea" })), dark = lam("monBlack", () => ({ color: "#22252e" }));
  b.add(B(X - 0.6, 0.36, -1.55, X + 0.6, 0.4, -1.05), wood);
  for (const [lx, lz] of [[-0.52, -1.48], [0.52, -1.48], [-0.52, -1.12], [0.52, -1.12]]) b.add(B(X + lx - 0.03, 0, lz - 0.03, X + lx + 0.03, 0.36, lz + 0.03), wood);
  b.add(cyl(0.09, 0.14, 0.09, 20), lam("bowl", () => ({ color: "#e8483c" })), At(X + 0.25, 0.4, -1.3));
  for (let i = 0; i < 9; i++) b.add(new THREE.SphereGeometry(0.035, 8, 6), lam("popcorn", () => ({ color: "#fff3c8" })), At(X + 0.25 + 0.07 * Math.cos(i * 2.1), 0.5 + 0.015 * (i % 3), -1.3 + 0.07 * Math.sin(i * 2.1)));
  // ---- side tables ----
  for (const t of [TABLE_R, TABLE_L]) {
    b.add(B(t.x - 0.28, t.y - 0.04, t.z - 0.28, t.x + 0.28, t.y, t.z + 0.28), wood);
    for (const [lx, lz] of [[-0.23, -0.23], [0.23, -0.23], [-0.23, 0.23], [0.23, 0.23]]) b.add(B(t.x + lx - 0.025, 0, t.z + lz - 0.025, t.x + lx + 0.025, t.y - 0.04, t.z + lz + 0.025), wood);
  }
  // hub: a small black puck with a glowing front (LED in world.ts)
  b.add(B(HUB[0] - 0.07, HUB[1], HUB[2] - 0.05, HUB[0] + 0.07, HUB[1] + 0.035, HUB[2] + 0.05), dark);
  // router: white box + two antennas; LEDs in world.ts; its cable runs down the table leg to the wall socket
  const [rx, ry, rz] = ROUTER;
  b.add(B(rx - 0.13, ry, rz - 0.09, rx + 0.13, ry + 0.06, rz + 0.09), white);
  for (const sx of [-0.1, 0.1]) b.add(cyl(0.014, 0.011, 0.24, 8), white, At(rx + sx, ry + 0.05, rz - 0.07, 0, 0, sx > 0 ? -0.2 : 0.2));
  // lamp on the left table
  const t = TABLE_L;
  b.add(cyl(0.08, 0.1, 0.05, 16), lam("lampBase", () => ({ color: "#3d6f8f" })), At(t.x - 0.12, t.y, t.z - 0.1));
  b.add(cyl(0.015, 0.015, 0.38, 8), dark, At(t.x - 0.12, t.y + 0.05, t.z - 0.1));
  b.add(cyl(0.17, 0.11, 0.2, 20), lam("shade", () => ({ color: "#fff1c8", side: THREE.DoubleSide })), At(t.x - 0.12, t.y + 0.4, t.z - 0.1));
  // smart speaker: grey fabric cylinder (top light ring in world.ts)
  b.add(cyl(0.075, 0.075, 0.17, 24), lam("spk", () => ({ map: fabric("spkT", "#8c93a3") })), At(SPEAKER[0], SPEAKER[1], SPEAKER[2]));
  b.add(cyl(0.075, 0.072, 0.012, 24), dark, At(SPEAKER[0], SPEAKER[1] + 0.17, SPEAKER[2]));
  // ---- the TV wall: low stand, the TV (picture in world.ts), framed art; wall clock rim (face + hands in world.ts) ----
  b.add(B(X - 1.1, 0, 3.0, X + 1.1, 0.5, 3.5), wood);
  b.add(B(X - 1.08, 0.08, 2.98, X - 0.02, 0.44, 3.0), lam("lvWood2", () => ({ color: "#a47448" })));
  b.add(B(X + 0.02, 0.08, 2.98, X + 1.08, 0.44, 3.0), lam("lvWood2", () => ({ color: "#a47448" })));
  b.add(B(TV.x - TV.w / 2 - 0.04, TV.y - TV.h / 2 - 0.04, TV.z, TV.x + TV.w / 2 + 0.04, TV.y + TV.h / 2 + 0.04, 3.49), dark);
  const ck = new THREE.CylinderGeometry(CLOCK.r + 0.03, CLOCK.r + 0.03, 0.05, 40); ck.rotateX(Math.PI / 2);
  b.add(ck, lam("clockRim", () => ({ color: "#e8483c" })), At(CLOCK.x, CLOCK.y, CLOCK.z + 0.01));
  b.add(wallZ(X - 2.6, X - 1.6, 1.3, 2.1, 3.49, 1.0, true), frameArt("artA", ["#ffe8b0", "#6aa84a", "#ff7a59"]), undefined, false);
  // back wall: two frames over the couch
  b.add(wallZ(X - 1.1, X - 0.2, 1.45, 2.15, -3.49, 0.9), frameArt("artB", ["#d6f0ff", "#3d6f8f", "#ffd166"]), undefined, false);
  b.add(wallZ(X + 0.25, X + 0.95, 1.5, 2.05, -3.49, 0.7), frameArt("artC", ["#fff1e0", "#e8604c", "#8a6aff"]), undefined, false);
  // plants in the corners
  for (const [x, z] of [[-3.0, -3.0], [3.0, 3.0], [-3.0, 3.0]]) {
    b.add(cyl(0.22, 0.17, 0.48, 14), lam("pot2", () => ({ color: "#f4f2ee" })), At(X + x, 0, z));
    for (let i = 0; i < 7; i++) b.add(new THREE.SphereGeometry(0.22, 10, 8), lam(i % 2 ? "leafA" : "leafB", () => ({ color: i % 2 ? "#4f8f3e" : "#6aa84a" })), At(X + x + 0.13 * Math.cos(i * 1.2), 0.62 + 0.13 * i, z + 0.13 * Math.sin(i * 1.2)));
  }
  // ceiling lamp
  b.add(cyl(0.3, 0.2, 0.18, 24), lam("ceilLamp", () => ({ color: "#fff6e6" })), At(X, 2.82, -0.5));
  b.build(root);
};

/** the sky (x 0): a puffy cloud island (lumpy white spheres) carrying the company's little server house: pale walls, a
 *  blue roof, a row of rack windows (pictures in world.ts), a door, a wall socket with the thick power cable hanging down;
 *  a road barrier + traffic cone in front (the "urgent maintenance"), plus far background clouds */
export const buildSky = (root: THREE.Object3D) => {
  const b = new Batch();
  const [ix, iy, iz] = ISLAND;
  // flat-shaded inked puffs (lit spheres read as snowballs): two whites, squashed
  const cw = [glow("cloudA", "#ffffff", 0.98), glow("cloudB", "#e9eef9", 1.0)];
  const puff = (x: number, y: number, z: number, r: number, k: number, sy = 0.68) => { const g = new THREE.SphereGeometry(r, 18, 12); g.scale(1.15, sy, 1); b.add(g, cw[k % 2], At(x, y, z), false); };
  for (let i = 0; i < 44; i++) { const a = i * 2.39996, rr = Math.sqrt((i + 0.5) / 44); puff(ix + 5.6 * rr * Math.cos(a), iy + 0.25 * Math.sin(i * 1.7), iz + 3.4 * rr * Math.sin(a), 1.7 - 0.5 * rr + 0.25 * Math.sin(i), i); }
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; puff(ix + 5.4 * Math.cos(a), iy - 0.7, iz + 3.4 * Math.sin(a), 1.3, i + 1, 0.6); }
  puff(ix - 0.3, iy - 0.2, iz + 3.2, 2.1, 0, 0.8); // the big front puff carrying the face
  // the server house
  const h = HOUSE, wall = lam("hsWall", () => ({ color: "#e9edf4" })), roofM = lam("hsRoof", () => ({ color: "#4a6fc2" })), trim = lam("hsTrim", () => ({ color: "#3a3f4c" }));
  const x0 = h.x - h.w / 2, x1 = h.x + h.w / 2, z0 = h.z - h.d / 2, z1 = h.z + h.d / 2, y0 = h.y - 1.2, y1 = y0 + h.h;
  b.add(B(x0, y0, z0, x1, y1, z1), wall);
  b.add(B(x0 - 0.12, y1, z0 - 0.12, x1 + 0.12, y1 + 0.18, z1 + 0.12), roofM);
  b.add(B(x0 + 0.3, y1 + 0.18, z0 + 0.4, x0 + 0.9, y1 + 0.5, z0 + 1.0), trim); // roof AC box
  // door (right) with a step
  b.add(B(x1 - 1.05, y0, z1, x1 - 0.35, y0 + 1.9, z1 + 0.04), lam("hsDoor", () => ({ color: "#e8604c" })));
  b.add(new THREE.SphereGeometry(0.05, 8, 6), lam("knob", () => ({ color: "#f2c43a" })), At(x1 - 0.48, y0 + 0.95, z1 + 0.07));
  // window frames for the 3 rack windows (left part)
  for (let i = 0; i < 3; i++) { const wx = x0 + 0.45 + i * 0.78; b.add(B(wx - 0.06, y0 + 0.55, z1, wx + 0.66, y0 + 2.05, z1 + 0.03), trim); }
  // wall socket (right of the door) + the power cable from it down over the cloud's edge
  b.add(B(x1 - 0.32, y0 + 0.42, z1, x1 + 0.02, y0 + 0.82, z1 + 0.05), lam("socket", () => ({ color: "#f4f1ea" })));
  for (const sx of [-0.05, 0.05]) b.add(B(x1 - 0.15 + sx - 0.012, y0 + 0.6, z1 + 0.05, x1 - 0.15 + sx + 0.012, y0 + 0.66, z1 + 0.055), lam("monBlack", () => ({ color: "#22252e" })));

  // barrier: two A-legs + a red/white striped board; a traffic cone
  const stripes = lam("stripes", () => ({ map: ctex("barrierT", 512, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#ffffff" : "#e8483c"; g.beginPath(); g.moveTo(i * 64, 64); g.lineTo(i * 64 + 32, 0); g.lineTo(i * 64 + 96, 0); g.lineTo(i * 64 + 64, 64); g.closePath(); g.fill(); } }) }));
  const bx = h.x - 0.6, bz = z1 + 1.3;
  b.add(B(bx - 1.0, y0 + 0.75, bz - 0.04, bx + 1.0, y0 + 1.0, bz + 0.04), stripes);
  for (const sx of [-0.85, 0.85]) b.add(B(bx + sx - 0.04, y0, bz - 0.04, bx + sx + 0.04, y0 + 1.0, bz + 0.04), white());
  const cone = new THREE.ConeGeometry(0.28, 0.75, 20); cone.translate(0, 0.375, 0);
  b.add(cone, lam("cone", () => ({ color: "#f08a2c" })), At(bx + 1.6, y0, bz + 0.3));
  b.add(cyl(0.2, 0.17, 0.12, 20), lam("coneBand", () => ({ color: "#ffffff" })), At(bx + 1.6, y0 + 0.3, bz + 0.3));
  b.add(B(bx + 1.25, y0, bz - 0.05, bx + 1.95, y0 + 0.05, bz + 0.65), lam("cone", () => ({ color: "#f08a2c" })));
  // background clouds (far, around the island)
  for (let k = 0; k < 7; k++) {
    const a = -1.2 + k * 0.42, cx = ix + 60 * Math.sin(a), cz = iz - 50 - 25 * Math.cos(a * 1.7), cy = iy + (k % 3 - 1) * 6;
    for (let i = 0; i < 6; i++) { const g = new THREE.SphereGeometry(4 + (i % 3), 14, 10); g.scale(1.2, 0.6, 1); b.add(g, cw[(i + k) % 2], At(cx + (i - 2.5) * 3.6, cy + Math.sin(i * 2.1) * 1.0, cz + Math.cos(i * 1.3) * 2), false); }
  }
  b.build(root);
};
const white = () => lam("lvWhite", () => ({ color: "#f4f1ea" }));
