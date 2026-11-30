// The places of the grenade short (crash-test yard + the electric SUV on jack stands), built from boxes, cylinders and painted Canvas2D textures (two-tone lit, inked by
// the world ink pass): airport, control room, US flight map, highway.
// Static geometry is merged per material; moving parts (planes, truck, screens, the floppy) live in world.ts.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, jit, grassHD, rep, water, facadeHD, roofHD, cloudHD } from "./paint";
import { twoTone } from "./shade";
import { STATION, BARRIER, CAR, PIT, RUNWAY } from "./story";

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

// ======================= the robot-cleaner short's places =======================

// ======================= the fire-station training yard + the burn tower stairwell =======================
const slabTex = () => ctex("slab", 512, 512, (g, r) => {
  g.fillStyle = "#d3cdc1"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 500; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.06)"; g.fillRect(r() * 512, r() * 512, 4, 4); }
  for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(90,80,90,0.06)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 60 + r() * 60, 30 + r() * 30, r() * 3, 0, 6.283); g.fill(); }
  g.strokeStyle = "rgba(60,50,60,0.45)"; g.lineWidth = 4; g.strokeRect(0, 0, 512, 512);
});
/** board-formed concrete with soot: dark smudges climbing from the openings (towerFace) or random (plain) */
const sootTex = (key: string, base: string, soot: number) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 300; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"; g.fillRect(r() * 512, r() * 512, 5, 5); }
  g.strokeStyle = "rgba(60,50,60,0.3)"; g.lineWidth = 3;
  for (let y = 0; y <= 512; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  for (let i = 0; i < soot; i++) { const x = r() * 512, y = r() * 512; const gr = g.createRadialGradient(x, y, 0, x, y, 90); gr.addColorStop(0, "rgba(40,34,42,0.35)"); gr.addColorStop(1, "rgba(40,34,42,0)"); g.fillStyle = gr; g.fillRect(x - 90, y - 90, 180, 180); }
});
/** fire-station front: red brick with three tall bays (roller doors, white frames), a white band */
const stationFront = () => ctex("stationFront", 2048, 1024, (g, r) => {
  const w = STATION.x1 - STATION.x0, h = STATION.h, sx = 2048 / w, sy = 1024 / h;
  g.fillStyle = "#8d9cae"; g.fillRect(0, 0, 2048, 1024);
  g.fillStyle = "rgba(60,30,30,0.35)";
  for (let y = 0; y < 1024; y += 22) { g.fillRect(0, y, 2048, 3); for (let x = (y / 22) % 2 ? 0 : 30; x < 2048; x += 60) g.fillRect(x, y, 3, 22); }
  for (let i = 0; i < 200; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"; g.fillRect(r() * 2048, r() * 1024, 30, 12); }
  g.fillStyle = "#f2ece0"; g.fillRect(0, 1024 - 6.6 * sy, 2048, 0.45 * sy);
  for (let i = 0; i < 3; i++) {
    const X = (1.2 + i * 4.6) * sx, Wd = 3.6 * sx, H = 4.6 * sy, Y = 1024 - H;
    g.fillStyle = "#f2ece0"; g.fillRect(X - 0.25 * sx, Y - 0.25 * sy, Wd + 0.5 * sx, H + 0.25 * sy);
    g.fillStyle = "#d9dde2"; g.fillRect(X, Y, Wd, H);
    g.strokeStyle = "rgba(60,64,80,0.45)"; g.lineWidth = 6;
    for (let y = Y + 40; y < 1024; y += 40) { g.beginPath(); g.moveTo(X, y); g.lineTo(X + Wd, y); g.stroke(); }
    g.fillStyle = "#3a4560"; for (let k = 0; k < 4; k++) g.fillRect(X + 20 + k * (Wd - 40) / 4, Y + 70, (Wd - 40) / 4 - 16, 50);
    g.strokeStyle = "#2a2028"; g.lineWidth = 8; g.strokeRect(X, Y, Wd, H);
  }
});
const hazard = () => ctex("hazard", 512, 64, (g) => {
  g.fillStyle = "#f2c22a"; g.fillRect(0, 0, 512, 64);
  g.fillStyle = "#2b2630"; for (let x = -64; x < 576; x += 64) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 32, 64); g.lineTo(x + 64, 0); g.lineTo(x + 32, 0); g.fill(); }
});
/** painted test-pad square: a white border with corner ticks (no letters) */
const padTex = () => ctex("pad", 512, 512, (g) => {
  g.clearRect(0, 0, 512, 512);
  g.strokeStyle = "#f4f0e6"; g.lineWidth = 16; g.strokeRect(24, 24, 464, 464);
  g.fillStyle = "#f4f0e6"; for (const [x, y] of [[24, 24], [424, 24], [24, 424], [424, 424]]) g.fillRect(x, y, 64, 64);
});

/** the crash-test yard: concrete pad, the low blast barrier, the test hall (station footprint), cones, trees */
export const buildTestYard = (root: THREE.Object3D) => {
  const b = new Batch();
  const grassM = lam("yGrass", () => ({ map: rep(grassHD(), 30, 30) }));
  b.add(floorQ(-190, 190, -190, 190, -0.02, 380), grassM, undefined, false);
  const slab = lam("ySlab", () => ({ map: rep(slabTex(), 1, 1) }));
  // concrete yard in 3 m tiles, cut around the inspection pit (tiles overlapping it are split into strips)
  const P = PIT, tq = (x0: number, x1: number, z0: number, z1: number) => { if (x1 - x0 > 0.001 && z1 - z0 > 0.001) b.add(quad(V(x0, 0.0, z1), V(x1, 0.0, z1), V(x1, 0.0, z0), V(x0, 0.0, z0), (x1 - x0) / 3, (z1 - z0) / 3), slab, undefined, false); };
  for (let x = -30; x < 30; x += 3) for (let z = -24; z < 14; z += 3) {
    const x1 = x + 3, z1 = z + 3;
    if (x1 <= P.x0 || x >= P.x1 || z1 <= P.z0 || z >= P.z1) { tq(x, x1, z, z1); continue; }
    tq(x, x1, z, Math.max(z, P.z0)); tq(x, x1, Math.min(z1, P.z1), z1);
    const za = Math.max(z, P.z0), zb = Math.min(z1, P.z1);
    tq(x, Math.max(x, P.x0), za, zb); tq(Math.min(x1, P.x1), x1, za, zb);
  }
  // the pit: concrete walls + floor, a yellow safety edge, a drain grate
  const pw = lam("pitWall", () => ({ map: rep(sootTex("pitSoot", "#bdb6aa", 3), 1, 1) }));
  b.add(floorQ(P.x0, P.x1, P.z0, P.z1, -P.d, 1.2), lam("pitFloor", () => ({ color: "#9e978c" })), undefined, false);
  b.add(wallZ(P.x0, P.x1, -P.d, 0, P.z0, 1.4), pw, undefined, false);
  b.add(wallZ(P.x0, P.x1, -P.d, 0, P.z1, 1.4, true), pw, undefined, false);
  b.add(wallX(P.z0, P.z1, -P.d, 0, P.x0, 1.4), pw, undefined, false);
  b.add(wallX(P.z0, P.z1, -P.d, 0, P.x1, 1.4, true), pw, undefined, false);
  const yel = lam("pitEdge", () => ({ color: "#f2c22a" }));
  b.add(quad(V(P.x0, 0.006, P.z0), V(P.x1, 0.006, P.z0), V(P.x1, 0.006, P.z0 - 0.12), V(P.x0, 0.006, P.z0 - 0.12)), yel, undefined, false);
  b.add(quad(V(P.x0, 0.006, P.z1 + 0.12), V(P.x1, 0.006, P.z1 + 0.12), V(P.x1, 0.006, P.z1), V(P.x0, 0.006, P.z1)), yel, undefined, false);
  b.add(B(P.x1 - 0.7, -P.d, P.z0 + 0.15, P.x1 - 0.2, -P.d + 0.02, P.z1 - 0.15), lam("grate", () => ({ color: "#4a4e5a" })), undefined, false);
  // bright yellow lower band on the pit walls (reads as a pit from inside)
  const band = lam("pitBand", () => ({ color: "#f2c22a" }));
  b.add(wallZ(P.x0, P.x1, -P.d, -P.d + 0.35, P.z0 + 0.005, 1.4), band, undefined, false);
  b.add(wallZ(P.x0, P.x1, -P.d, -P.d + 0.35, P.z1 - 0.005, 1.4, true), band, undefined, false);
  // the two steel runways under the wheels, spanning the pit, on short cross beams
  const rw = lam("runway", () => ({ color: "#5d6f8a" })), rwT = lam("runwayTop", () => ({ color: "#8597b0" }));
  for (const sz of [-1, 1]) { const zc = CAR.z + sz * RUNWAY.dz;
    b.add(B(P.x0 - 0.4, -0.16, zc - RUNWAY.hw, P.x1 + 0.4, -0.01, zc + RUNWAY.hw), rw);
    b.add(B(P.x0 - 0.4, -0.01, zc - RUNWAY.hw, P.x1 + 0.4, 0.0, zc + RUNWAY.hw), rwT, undefined, false);
    b.add(B(P.x0 - 0.4, -0.01, zc - RUNWAY.hw - 0.03, P.x1 + 0.4, 0.06, zc - RUNWAY.hw), rw);
    b.add(B(P.x0 - 0.4, -0.01, zc + RUNWAY.hw, P.x1 + 0.4, 0.06, zc + RUNWAY.hw + 0.03), rw);
  }
  // the painted test square around the pit
  const pm = new THREE.MeshLambertMaterial({ map: padTex(), transparent: true, depthWrite: false });
  for (const [x0, x1, z0, z1] of [[CAR.x - 3.4, CAR.x + 3.4, CAR.z - 2.6, P.z0 - 0.12], [CAR.x - 3.4, CAR.x + 3.4, P.z1 + 0.12, CAR.z + 2.6]] as [number, number, number, number][]) {
    const g = floorQ(x0, x1, z0, z1, 0.01, 1); const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) { const px = (g.attributes.position as THREE.BufferAttribute).getX(i), pz = (g.attributes.position as THREE.BufferAttribute).getZ(i); uv.setXY(i, (px - (CAR.x - 3.4)) / 6.8, 1 - (pz - (CAR.z - 2.6)) / 5.2); }
    const pad = new THREE.Mesh(g, twoTone(pm)); pad.receiveShadow = true; root.add(pad);
  }
  // the blast barrier: concrete blocks with a hazard band on the car side and on our side
  const conc = lam("barConc", () => ({ map: rep(sootTex("barSoot", "#c9c3b8", 2), 1, 1) })), hz = lam("hazardM", () => ({ map: hazard() }));
  const BR = BARRIER;
  for (let x = BR.x0; x < BR.x1 - 0.01; x += 1.7) {
    b.add(B(x + 0.03, 0, BR.z - BR.d / 2, x + 1.67, BR.h, BR.z + BR.d / 2), conc);
    b.add(B(x + 0.03, BR.h - 0.2, BR.z + BR.d / 2, x + 1.67, BR.h - 0.08, BR.z + BR.d / 2 + 0.005), hz, undefined, false);
    b.add(B(x + 0.03, BR.h - 0.2, BR.z - BR.d / 2 - 0.005, x + 1.67, BR.h - 0.08, BR.z - BR.d / 2), hz, undefined, false);
  }
  // the test hall
  const S = STATION;
  b.add(B(S.x0, 0, S.z0, S.x1, S.h, S.z1 - 0.01), lam("stSide", () => ({ color: "#8d9cae" })));
  b.add(quad(V(S.x0, 0, S.z1), V(S.x1, 0, S.z1), V(S.x1, S.h, S.z1), V(S.x0, S.h, S.z1)), lam("stFront", () => ({ map: stationFront() })));
  b.add(B(S.x0 - 0.2, S.h, S.z0 - 0.2, S.x1 + 0.2, S.h + 0.4, S.z1 + 0.2), lam("stCap", () => ({ color: "#f2ece0" })));
  // a second low hall on the right
  b.add(B(10, 0, -24, 26, 5.5, -14), lam("hall2", () => ({ color: "#c9b48e" })));
  b.add(B(9.8, 5.5, -24.2, 26.2, 5.8, -13.8), lam("stCap", () => ({ color: "#f2ece0" })));
  // cones round the pad
  const cone = lam("cone", () => ({ color: "#ff7a1e" })), cw = lam("coneW", () => ({ color: "#f4f0e6" }));
  for (const [x, z] of [[-4.0, -7.2], [4.2, -7.0], [-4.3, -1.6], [4.5, -1.4], [6.5, 0.8]] as [number, number][]) {
    const g1 = new THREE.ConeGeometry(0.22, 0.6, 16); g1.translate(0, 0.3, 0); b.add(g1, cone, At(x, 0, z));
    b.add(cyl(0.16, 0.13, 0.08, 16), cw, At(x, 0.27, z));
    b.add(B(x - 0.25, 0, z - 0.25, x + 0.25, 0.04, z + 0.25), cone);
  }
  // a tyre stack and a tool cart near the hall
  const tyre = lam("tyre", () => ({ color: "#2b2f3a" }));
  for (let k = 0; k < 4; k++) b.add(new THREE.TorusGeometry(0.34, 0.13, 10, 20).rotateX(Math.PI / 2), tyre, At(-7.5, 0.13 + k * 0.26, -8.5));
  b.add(B(6.5, 0.2, -9.6, 7.6, 0.95, -9.0), lam("cartRed", () => ({ color: "#c8312a" })));
  for (let i = 0; i < 16; i++) tree(b, -60 + i * 8 + 2 * Math.sin(i * 2.1), -36 - 3 * ((i * 7) % 3), 1.6 + 0.3 * ((i * 5) % 3) / 2, i % 3);
  for (let i = 0; i < 10; i++) tree(b, 34 + 3 * Math.sin(i), -30 + i * 7, 1.5, (i + 1) % 3);
  for (let i = 0; i < 10; i++) tree(b, -42 + 3 * Math.cos(i), -24 + i * 7, 1.5, (i + 2) % 3);
  for (let i = 0; i < 12; i++) tree(b, -40 + i * 7, 26 + 2 * Math.sin(i), 1.4, i % 3);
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
export const makeCar = () => {
  const g = new THREE.Group();
  const body = lam("carBody", () => ({ color: "#2f9bb0" })), dark = lam("carDark", () => ({ color: "#2b2d36" })), grey = lam("carGrey", () => ({ color: "#b9bec8" }));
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
