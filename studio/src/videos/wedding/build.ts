// The places of the remote short (living room + cloud island); helpers from the outage short (phone store + back office); helpers from the floppy-disk short, built from boxes, cylinders and painted Canvas2D textures (two-tone lit, inked by
// the world ink pass): airport, control room, US flight map, highway.
// Static geometry is merged per material; moving parts (planes, truck, screens, the floppy) live in world.ts.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, jit, grassHD, rep, water, facadeHD, roofHD, cloudHD } from "./paint";
import { twoTone } from "./shade";
import { ROOM, RACKS_X, RACK_Z, ARCH, DESK, MON, CRADLE } from "./story";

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


// ======================= the arcade short's server room =======================
const floorTileTex = () => ctex("srvFloor", 512, 512, (g, r) => {
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = jit(r, "#7d8aa6", 0.04, 3, 0.06); g.fillRect(i * 128, j * 128, 128, 128);
    g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(i * 128 + 10, j * 128 + 10, 108, 6); }
  g.strokeStyle = "rgba(38,30,50,0.75)"; g.lineWidth = 5;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
});
const ceilTex = () => ctex("srvCeil", 256, 256, (g) => {
  g.fillStyle = "#e6e8ee"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "rgba(60,60,80,0.35)"; g.lineWidth = 4; g.strokeRect(0, 0, 256, 256);
});
/** cabinet side art: big diagonal colour stripes + stars (no letters) */
const sideArt = (key: string, col: string) => ctex(key, 256, 512, (g) => {
  g.fillStyle = col; g.fillRect(0, 0, 256, 512);
  const cols = ["#ffd23c", "#ffffff", "#241726"];
  for (let i = 0; i < 3; i++) { g.fillStyle = cols[i]; g.beginPath(); g.moveTo(0, 300 + i * 46); g.lineTo(256, 180 + i * 46); g.lineTo(256, 204 + i * 46); g.lineTo(0, 324 + i * 46); g.closePath(); g.fill(); }
  g.fillStyle = "rgba(255,255,255,0.8)";
  for (const [x, y, rr] of [[70, 90, 22], [180, 60, 14], [150, 450, 18]]) { g.beginPath(); for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + (j * Math.PI) / 5, q = j % 2 ? rr * 0.42 : rr; g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } g.closePath(); g.fill(); }
});
/** the server room (x 800): blue-grey raised-floor tiles, pale teal walls, a ceiling of panels with light strips, a row of 16
 *  dark racks on the back wall (glowing fronts + the opened door in world.ts), cable tray over them, and six chunky arcade
 *  cabinets in a row (coloured bodies + side art, dark bezels, slanted control panels with a joystick and three buttons, coin
 *  doors, a marquee strip; screens + marquee glow + alarm beacons in world.ts) */
export const buildArcade = (root: THREE.Object3D) => {
  const b = new Batch();
  const X = ROOM;
  room(b, X, 11, 9, 3.2, lam("srvFloorM", () => ({ map: rep(floorTileTex(), 1, 1) })), lam("srvWall", () => ({ map: paintWall("srvWallT", "#9fc2c4", "#7fa6aa") })), lam("srvCeilM", () => ({ map: rep(ceilTex(), 1, 1) })), 1.2);
  const dark = lam("rackBody", () => ({ color: "#2b2f3a" })), trim = lam("rackTrim", () => ({ color: "#4a5060" })), steel = lam("steel", () => ({ color: "#9aa3b8" }));
  // ---- the rack row on the back wall ----
  for (const rx of RACKS_X) {
    b.add(B(X + rx - 0.29, 0, -4.4, X + rx + 0.29, 2.05, RACK_Z - 0.02), dark);
    b.add(B(X + rx - 0.3, 2.05, -4.4, X + rx + 0.3, 2.1, RACK_Z), trim);
    b.add(B(X + rx - 0.3, 0, RACK_Z - 0.02, X + rx + 0.3, 0.08, RACK_Z + 0.02), trim);
  }
  // cable tray above the racks, with bundled cables
  b.add(B(X - 5.3, 2.42, -3.95, X + 5.3, 2.47, -3.35), steel);
  for (let i = 0; i < 3; i++) { const g = new THREE.CylinderGeometry(0.05, 0.05, 10.5, 8); g.rotateZ(Math.PI / 2); b.add(g, lam(["cabA", "cabB", "cabC"][i], () => ({ color: ["#e8483c", "#3f7fbf", "#f2c43a"][i] })), At(X, 2.52, -3.85 + i * 0.2)); }
  for (const sx of [-4.8, -1.6, 1.6, 4.8]) b.add(B(X + sx - 0.02, 2.47, -3.7, X + sx + 0.02, 3.2, -3.66), steel);
  // light strips on the ceiling
  for (const lz of [-2.6, 0.2, 2.8]) for (const lx of [-3.3, 0, 3.3]) b.add(B(X + lx - 1.1, 3.16, lz - 0.1, X + lx + 1.1, 3.2, lz + 0.1), glow("ceilStrip", "#fff6e6", 1.6), undefined, false);
  // a wall stripe + floor-standing plant + a water cooler on the left (scale cues)
  b.add(B(X - 5.49, 1.05, -4.4, X - 5.47, 1.2, 4.4), lam("stripeW", () => ({ color: "#f2a93a" })), undefined, false);
  b.add(B(X + 5.47, 1.05, -4.4, X + 5.49, 1.2, 4.4), lam("stripeW", () => ({ color: "#f2a93a" })), undefined, false);
  b.add(cyl(0.22, 0.17, 0.5, 14), lam("pot2", () => ({ color: "#f4f2ee" })), At(X - 5.0, 0, -2.4));
  for (let i = 0; i < 7; i++) b.add(new THREE.SphereGeometry(0.22, 10, 8), lam(i % 2 ? "leafA" : "leafB", () => ({ color: i % 2 ? "#4f8f3e" : "#6aa84a" })), At(X - 5.0 + 0.13 * Math.cos(i * 1.2), 0.64 + 0.13 * i, -2.4 + 0.13 * Math.sin(i * 1.2)));
  b.add(B(X + 4.85, 0, -2.2, X + 5.25, 1.0, -1.8), lam("lvWhite", () => ({ color: "#f4f1ea" })));
  b.add(cyl(0.16, 0.16, 0.42, 16), lam("cooler", () => ({ color: "#8fd0f0" })), At(X + 5.05, 1.0, -2.0));
  // ---- the wedding: a white flower arch in front of the racks ----
  const white = lam("archWhite", () => ({ color: "#f4f1ea" })), green = lam("leafA", () => ({ color: "#4f8f3e" })), green2 = lam("leafB", () => ({ color: "#6aa84a" }));
  const fl = [lam("flPink", () => ({ color: "#ff8fb0" })), lam("flWhite", () => ({ color: "#fbf8f2" })), lam("flRed", () => ({ color: "#e8483c" })), lam("flBlush", () => ({ color: "#ffd0e0" }))];
  const AX = X + ARCH.x, AZ = ARCH.z, R = ARCH.r;
  for (const sx of [-1, 1]) {
    b.add(cyl(0.06, 0.06, ARCH.h, 14), white, At(AX + sx * R, 0, AZ));
    b.add(cyl(0.16, 0.18, 0.12, 16), white, At(AX + sx * R, 0, AZ));
  }
  const ring = new THREE.TorusGeometry(R, 0.06, 10, 36, Math.PI); b.add(ring, white, At(AX, ARCH.h, AZ));
  for (let i = 0; i <= 26; i++) {
    // flowers along the ring and down the posts' upper halves
    const u = i / 26, a = Math.PI * u, x = AX + R * Math.cos(a), y = ARCH.h + R * Math.sin(a);
    b.add(new THREE.SphereGeometry(0.1 + 0.03 * ((i * 7) % 3), 10, 8), fl[(i * 3) % 4], At(x, y, AZ + 0.03 * ((i % 2) * 2 - 1)));
    if (i % 2) b.add(new THREE.SphereGeometry(0.09, 8, 6), i % 4 === 1 ? green : green2, At(x * 0.98 + AX * 0.02, y - 0.06, AZ - 0.06));
  }
  for (const sx of [-1, 1]) for (let i = 0; i < 7; i++) {
    const y = ARCH.h - 0.15 - i * 0.16; b.add(new THREE.SphereGeometry(0.09 + 0.02 * (i % 2), 10, 8), fl[(i + (sx > 0 ? 1 : 2)) % 4], At(AX + sx * (R + 0.02 * (i % 2)), y, AZ + 0.05));
    b.add(new THREE.SphereGeometry(0.08, 8, 6), green, At(AX + sx * (R - 0.08), y - 0.08, AZ - 0.02));
  }
  // flower pedestals either side of the arch
  for (const sx of [-1, 1]) {
    b.add(cyl(0.12, 0.09, 0.95, 14), white, At(AX + sx * 1.55, 0, AZ + 0.2));
    for (let i = 0; i < 6; i++) b.add(new THREE.SphereGeometry(0.11, 10, 8), fl[(i + 1) % 4], At(AX + sx * 1.55 + 0.11 * Math.cos(i * 1.2), 1.0 + 0.05 * (i % 2), AZ + 0.2 + 0.11 * Math.sin(i * 1.2)));
  }
  // the aisle runner (cream with a red border) from the arch to the front
  const runTex = ctex("runner", 128, 512, (g) => { g.fillStyle = "#f6efe2"; g.fillRect(0, 0, 128, 512); g.fillStyle = "#c94a5a"; g.fillRect(0, 0, 14, 512); g.fillRect(114, 0, 14, 512);
    g.fillStyle = "rgba(255,143,176,0.5)"; for (let y = 30; y < 512; y += 64) { g.beginPath(); g.arc(64, y, 9, 0, 6.283); g.fill(); } });
  b.add(B(X - 0.55, 0.002, AZ + 0.1, X + 0.55, 0.012, 4.2), lam("runnerM", () => ({ map: rep(runTex, 1, 6) })), undefined, false);
  // bunting: pink / white pennants on two strings sagging over the room
  const pen = [lam("penPink", () => ({ color: "#ff8fb0", side: THREE.DoubleSide })), lam("penWhite", () => ({ color: "#fbf8f2", side: THREE.DoubleSide })), lam("penGold", () => ({ color: "#f2c43a", side: THREE.DoubleSide }))];
  for (const [zb, y0] of [[-2.7, 2.85], [-0.6, 2.95]] as const) {
    for (let i = 0; i < 22; i++) {
      const u = i / 21, x = X - 4.6 + 9.2 * u, y = y0 - 0.32 * Math.sin(Math.PI * u) * 1.0;
      const g = new THREE.BufferGeometry().setFromPoints([V(-0.13, 0, 0), V(0.13, 0, 0), V(0, -0.28, 0)]); g.computeVertexNormals();
      b.add(g, pen[i % 3], At(x, y, zb), false);
    }
    const pts: THREE.Vector3[] = []; for (let i = 0; i <= 30; i++) { const u = i / 30; pts.push(V(X - 4.6 + 9.2 * u, y0 - 0.32 * Math.sin(Math.PI * u) + 0.01, zb)); }
    b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.012, 5), lam("monBlack", () => ({ color: "#22252e" })), undefined, false);
  }
  // ---- the test desk on the right: top, legs, modesty panel, monitor body on a stand (screen in world.ts), keyboard ----
  const deskM = lam("deskTop", () => ({ color: "#d9c6a4" })), deskL = lam("deskLeg", () => ({ color: "#4a5060" }));
  const dx0 = X + DESK.x - DESK.w / 2, dx1 = X + DESK.x + DESK.w / 2, dz0 = DESK.z - DESK.d / 2, dz1 = DESK.z + DESK.d / 2;
  b.add(B(dx0, DESK.top - 0.04, dz0, dx1, DESK.top, dz1), deskM);
  for (const lx of [dx0 + 0.05, dx1 - 0.08]) b.add(B(lx, 0, dz0 + 0.05, lx + 0.04, DESK.top - 0.04, dz1 - 0.05), deskL);
  b.add(B(dx0 + 0.05, 0.25, dz1 - 0.1, dx1 - 0.05, DESK.top - 0.04, dz1 - 0.07), lam("deskPanel", () => ({ color: "#bfae8e" })));
  const mx = X + MON.x;
  b.add(B(mx - MON.w / 2 - 0.04, MON.y - MON.h / 2 - 0.04, MON.z - 0.06, mx + MON.w / 2 + 0.04, MON.y + MON.h / 2 + 0.04, MON.z - 0.005), lam("monBlack", () => ({ color: "#22252e" })));
  b.add(B(mx - 0.04, DESK.top, MON.z - 0.08, mx + 0.04, MON.y - MON.h / 2, MON.z - 0.04), lam("monBlack", () => ({ color: "#22252e" })));
  b.add(B(mx - 0.16, DESK.top, MON.z - 0.14, mx + 0.16, DESK.top + 0.015, MON.z + 0.02), lam("monBlack", () => ({ color: "#22252e" })));
  b.add(B(mx - 0.25, DESK.top, DESK.z + 0.1, mx + 0.2, DESK.top + 0.025, DESK.z + 0.24), lam("kbd", () => ({ color: "#e6e8ee" })));
  // a desk chair pushed back (empty: nobody is working)
  b.add(B(X + 2.85, 0.45, -0.55, X + 3.35, 0.52, -0.05), lam("chairS", () => ({ color: "#3f7fbf" })));
  b.add(B(X + 2.85, 0.52, -0.08, X + 3.35, 1.05, -0.02), lam("chairS", () => ({ color: "#3f7fbf" })));
  b.add(cyl(0.03, 0.03, 0.45, 8), steel, At(X + 3.1, 0, -0.3)); b.add(cyl(0.25, 0.25, 0.04, 12), deskL, At(X + 3.1, 0, -0.3));
  // ---- the cradle on the left: white wooden basket on two rockers, a pink blanket ----
  const cw = lam("cradleW", () => ({ color: "#fbf8f2" })), cx = X + CRADLE.x, cz = CRADLE.z, hl = CRADLE.l / 2, hw = CRADLE.w / 2, y0 = 0.16;
  b.add(B(cx - hl, y0, cz - hw, cx + hl, y0 + 0.05, cz + hw), cw);
  b.add(B(cx - hl, y0, cz + hw - 0.04, cx + hl, CRADLE.rim, cz + hw), cw); b.add(B(cx - hl, y0, cz - hw, cx + hl, CRADLE.rim, cz - hw + 0.04), cw);
  b.add(B(cx - hl, y0, cz - hw, cx - hl + 0.04, CRADLE.rim + 0.18, cz + hw), cw); b.add(B(cx + hl - 0.04, y0, cz - hw, cx + hl, CRADLE.rim + 0.08, cz + hw), cw);
  b.add(B(cx - hl + 0.04, CRADLE.rim - 0.14, cz + hw + 0.001, cx + hl - 0.04, CRADLE.rim - 0.06, cz + hw + 0.004), lam("flPink", () => ({ color: "#ff8fb0" })), undefined, false);
  for (const sz of [-1, 1]) { const g = new THREE.TorusGeometry(0.75, 0.03, 6, 24, 1.1); g.rotateZ(-Math.PI / 2 - 0.55); b.add(g, lam("cradleR", () => ({ color: "#d9b98a" })), At(cx, 0.78 + 0.0, cz + sz * (hw - 0.06))); }
  b.add(B(cx - hl + 0.06, y0 + 0.05, cz - hw + 0.05, cx + hl - 0.06, y0 + 0.3, cz + hw - 0.05), lam("blanket", () => ({ color: "#ffc2d6" })));
  // a little round cake table between the arch and the cradle
  b.add(cyl(0.38, 0.38, 0.04, 24), lam("clothW", () => ({ color: "#fbf8f2" })), At(X - 2.0, 0.74, -2.35));
  b.add(cyl(0.4, 0.36, 0.74, 24), lam("clothW", () => ({ color: "#fbf8f2" })), At(X - 2.0, 0, -2.35));
  for (const [ry, rr, hh] of [[0.78, 0.22, 0.14], [0.92, 0.16, 0.12], [1.04, 0.1, 0.1]]) b.add(cyl(rr, rr, hh, 20), lam("cake", () => ({ color: "#fbf3ea" })), At(X - 2.0, ry, -2.35));
  b.add(new THREE.SphereGeometry(0.05, 8, 6), fl[2], At(X - 2.0, 1.17, -2.35));
  b.build(root);
};

