// The places of the in-game concert short (night arena island + day beach); helpers from the floppy-disk short, built from boxes, cylinders and painted Canvas2D textures (two-tone lit, inked by
// the world ink pass): airport, control room, US flight map, highway.
// Static geometry is merged per material; moving parts (planes, truck, screens, the floppy) live in world.ts.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, jit, grassHD, rep, water, facadeHD, roofHD, cloudHD } from "./paint";
import { twoTone } from "./shade";
import { ARENA, BEACH, STAGE_Y, STAGE_FRONT, LED, SIDE, ISLE, ROCK, CHEST } from "./story";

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

// ======================= the in-game concert short's places =======================
export const starsTex = () => ctex("stars", 2048, 1024, (g, r) => {
  g.clearRect(0, 0, 2048, 1024);
  for (let i = 0; i < 1500; i++) {
    const x = r() * 2048, y = r() * 1024, s = r() < 0.08 ? 2.6 : r() < 0.3 ? 1.6 : 1.0;
    g.fillStyle = r() < 0.15 ? "#ffe8c8" : r() < 0.3 ? "#cfe0ff" : "#ffffff"; g.globalAlpha = 0.5 + 0.5 * r();
    g.beginPath(); g.arc(x, y, s, 0, 6.283); g.fill();
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 18; i++) {
    const x = r() * 2048, y = r() * 1024, l = 7 + r() * 6;
    g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - l, y); g.lineTo(x + l, y); g.moveTo(x, y - l); g.lineTo(x, y + l); g.stroke();
  }
});
const AVA = ["#e8483c", "#2fa39a", "#f2c43a", "#7b5ac9", "#3a8ee8", "#ff7ad9", "#f08a2c", "#6ac46a", "#f4f1ea"];
/** the crowd seen from above: a dense carpet of colourful avatar heads + shoulders (tiles every 6 m) */
export const crowdTopTex = () => ctex("crowdTop", 1024, 1024, (g, r) => {
  g.fillStyle = "#2a2340"; g.fillRect(0, 0, 1024, 1024);
  const N = 16, c0 = 1024 / N;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + 0.5 + (j % 2) * 0.5) * c0 + (r() - 0.5) * 14, y = (j + 0.5) * c0 + (r() - 0.5) * 14;
    const c = AVA[Math.floor(r() * AVA.length)];
    g.fillStyle = c; g.beginPath(); g.ellipse(x, y + 10, 27, 20, 0, 0, 6.283); g.fill();
    g.fillStyle = r() < 0.5 ? "#3a2a2a" : r() < 0.5 ? "#e0b040" : "#5a3b2a"; g.beginPath(); g.arc(x, y - 6, 15, 0, 6.283); g.fill();
  }
});
const sandTex = () => ctex("sand", 512, 512, (g, r) => {
  g.fillStyle = "#f1d9a4"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.10)" : "rgba(150,110,60,0.10)"; g.fillRect(r() * 512, r() * 512, 3, 3); }
  for (let i = 0; i < 14; i++) { g.strokeStyle = "rgba(190,150,90,0.22)"; g.lineWidth = 4; g.beginPath(); const y = r() * 512; g.moveTo(0, y); g.bezierCurveTo(170, y - 20, 340, y + 20, 512, y); g.stroke(); }
});
const rockLump = (b: Batch, x: number, y: number, z: number, sx: number, sy: number, sz: number, m: THREE.Material, seed = 1) => {
  const g = new THREE.SphereGeometry(1, 20, 14), pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), k = 0.88 + 0.12 * Math.sin(x * 2.3 + seed) * Math.cos(z * 2.1 + y * 1.7 + seed * 2.0); pos.setXYZ(i, x * k, y * k, z * k); }
  g.computeVertexNormals(); g.scale(sx, sy, sz);
  b.add(g, m, At(x, y, z, 0, seed, 0));
};
/** a palm: a curved trunk of rings + 8 drooping fronds */
export const palm = (b: Batch, x: number, z: number, s: number, lean = 0.25, ry = 0) => {
  const trunk = [lam("palmTrunkA", () => ({ color: "#9a7048" })), lam("palmTrunkB", () => ({ color: "#80593a" }))];
  const leaf = [lam("palmLeafA", () => ({ color: "#3f9a4a" })), lam("palmLeafB", () => ({ color: "#2f7d3e" }))];
  const n = 9, H = 6.2 * s;
  let tx = 0, ty = 0;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, y = u * H, ox = lean * H * u * u;
    b.add(cyl(0.24 * s * (1 - 0.35 * u), 0.2 * s * (1 - 0.35 * u), H / n * 1.05, 10), trunk[i % 2], At(x + ox * Math.cos(ry), y - H / n / 2, z + ox * Math.sin(ry), 0, 0, -lean * 1.6 * u));
    tx = ox; ty = y;
  }
  const cx = x + tx * Math.cos(ry), cz = z + tx * Math.sin(ry), cy = ty + 0.2 * s;
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + 0.3, g = new THREE.ConeGeometry(0.42 * s, 3.2 * s, 4, 1);
    g.scale(1, 1, 0.18); g.translate(0, 1.6 * s, 0);
    b.add(g, leaf[k % 2], new THREE.Matrix4().compose(V(cx, cy, cz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a, 1.9 + 0.25 * Math.sin(k * 2.3), "YXZ")), V(1, 1, 1)));
  }
  b.add(new THREE.SphereGeometry(0.32 * s, 10, 8), trunk[1], At(cx, cy - 0.1 * s, cz));
};
const isleUnder = (b: Batch, x: number, z: number, r: number, depth: number, seed = 1) => {
  const g = new THREE.ConeGeometry(r, depth, 14, 4, true), pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); if (y < depth / 2 - 0.01) { const k = 0.8 + 0.35 * Math.abs(Math.sin(i * 2.3 + seed)); pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k); } }
  g.computeVertexNormals(); g.rotateX(Math.PI); g.translate(0, -depth / 2, 0);
  b.add(g, lam("isleRock", () => ({ color: "#a07a5e" })), At(x, 0, z, 0, seed, 0));
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; b.add(new THREE.SphereGeometry(0.5, 8, 6), glow("edgeLamp" + (i % 3), ["#7ff6ff", "#ff7ad9", "#ffd84a"][i % 3], 2.2), At(x + (r - 0.6) * Math.cos(a), 0.4, z + (r - 0.6) * Math.sin(a)), false); }
  b.add(new THREE.CylinderGeometry(r, r * 0.97, 1.2, 40), lam("isleDirt", () => ({ color: "#8a6a4a" })), At(x, -0.6, z));
};

/** the night ARENA (x 0): a floating grass island, the giant stage (deck, LED wall frame, truss towers, speaker stacks,
 *  side-screen frames), the crowd carpet, palms round the edge, little floating islands far out */
export const buildArena = (root: THREE.Object3D) => {
  const b = new Batch();
  const X = ARENA;
  const grassM = lam("isleGrass", () => ({ map: rep(grassHD(), 18, 18) }));
  b.add(new THREE.CircleGeometry(ISLE.r, 64).rotateX(-Math.PI / 2), grassM, At(X + ISLE.x - X, 0, ISLE.z), false);
  isleUnder(b, X, ISLE.z, ISLE.r, 46, 2);
  // the crowd carpet (from above); the near rows are cards in cast.ts
  b.add(quad(V(X - 34, 0.03, 66), V(X + 34, 0.03, 66), V(X + 34, 0.03, STAGE_FRONT + 1.5), V(X - 34, 0.03, STAGE_FRONT + 1.5), 68 / 12, (66 - STAGE_FRONT) / 12),
    lam("crowdTopM", () => ({ map: rep(crowdTopTex(), 1, 1) })), undefined, false);
  // stage deck + glowing lip
  const deck = lam("stageDeck2", () => ({ color: "#2c2440" })), edge = lam("stageEdge2", () => ({ color: "#1c1830" }));
  b.add(B(X - 16, 0, -35, X + 16, STAGE_Y, STAGE_FRONT, 2), deck);
  b.add(B(X - 16, STAGE_Y - 0.14, STAGE_FRONT - 0.02, X + 16, STAGE_Y, STAGE_FRONT + 0.06), glow("stageLip2", "#ff7ad9", 2.2));
  b.add(B(X - 16, 0.3, STAGE_FRONT, X + 16, 0.42, STAGE_FRONT + 0.04), glow("stageLip3", "#7ff6ff", 1.8));
  // LED wall frame
  const L = LED;
  b.add(B(L.x - L.w / 2 - 0.5, L.y - L.h / 2 - 0.5, L.z - 0.8, L.x + L.w / 2 + 0.5, L.y + L.h / 2 + 0.5, L.z - 0.05), edge);
  // truss towers + top truss
  const truss = lam("truss", () => ({ color: "#9aa0b4" }));
  for (const sx of [-1, 1]) {
    for (const dx of [-0.5, 0.5]) for (const dz of [-0.5, 0.5]) b.add(cyl(0.09, 0.09, 19.5, 6), truss, At(X + sx * 16.6 + dx, 0, STAGE_FRONT - 1.5 + dz));
    for (let k = 0; k < 13; k++) b.add(B(X + sx * 16.6 - 0.55, k * 1.5 + 0.7, STAGE_FRONT - 2.05, X + sx * 16.6 + 0.55, k * 1.5 + 0.8, STAGE_FRONT - 0.95), truss);
  }
  b.add(B(X - 17.2, 19.0, STAGE_FRONT - 2.1, X + 17.2, 19.9, STAGE_FRONT - 0.9), truss);
  for (let i = -6; i <= 6; i++) b.add(cyl(0.32, 0.24, 0.55, 12), edge, At(X + i * 2.5, 18.45, STAGE_FRONT - 1.5));
  // speaker stacks at the stage front corners
  const spk = lam("spkBox", () => ({ color: "#2a2a34" })), cone = lam("spkCone", () => ({ color: "#4a4a5a" }));
  for (const sx of [-12.5, 12.5]) for (let k = 0; k < 3; k++) {
    const y0 = STAGE_Y + k * 1.6;
    b.add(B(X + sx - 1.0, y0, STAGE_FRONT - 2.4, X + sx + 1.0, y0 + 1.55, STAGE_FRONT - 1.0), spk);
    b.add(cyl(0.55, 0.55, 0.05, 24), cone, At(X + sx, y0 + 0.78, STAGE_FRONT - 0.98, Math.PI / 2, 0, 0));
  }
  // side screen frames
  for (const sx of [-1, 1]) {
    b.add(B(X + sx * SIDE.x - SIDE.w / 2 - 0.35, SIDE.y - SIDE.h / 2 - 0.35, SIDE.z - 0.5, X + sx * SIDE.x + SIDE.w / 2 + 0.35, SIDE.y + SIDE.h / 2 + 0.35, SIDE.z - 0.04), edge);
    b.add(cyl(0.35, 0.35, SIDE.y - SIDE.h / 2, 10), truss, At(X + sx * SIDE.x, 0, SIDE.z - 0.3));
  }
  // palms + rocks round the island edge (not in front of the stage)
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2, r = ISLE.r - 4 - 3 * Math.abs(Math.sin(i * 1.7));
    const x = X + r * Math.cos(a), z = ISLE.z + r * Math.sin(a);
    if (z < -30 && Math.abs(x - X) < 30) continue;
    palm(b, x, z, 1.25 + 0.3 * Math.sin(i * 2.1), 0.22, a + Math.PI);
    if (i % 3 === 0) rockLump(b, x + 3, 0.4, z + 2, 1.6, 1.1, 1.4, lam("rockG", () => ({ color: "#8a8494" })), i);
  }
  // floating gems (game pickups) over the crowd's edges + little floating islands far out
  const gemC = ["#7ff6ff", "#ff7ad9", "#ffd84a"];
  for (let i = 0; i < 10; i++) {
    const x = X + (i % 2 ? 1 : -1) * (24 + 6 * Math.sin(i * 1.3)), z = -14 + i * 7, y = 7 + 3 * Math.sin(i * 2.1);
    b.add(new THREE.OctahedronGeometry(0.9, 0).scale(0.75, 1.3, 0.75), glow("gem" + (i % 3), gemC[i % 3], 1.9), At(x, y, z, 0, i, 0), false);
  }
  for (let i = 0; i < 9; i++) {
    const a = -0.2 + (i / 9) * Math.PI * 2, r = 170 + 70 * Math.abs(Math.sin(i * 1.9)), x = X + r * Math.cos(a), z = ISLE.z + r * Math.sin(a), y = -20 + 40 * Math.abs(Math.sin(i * 2.7));
    const rr = 10 + 8 * Math.abs(Math.cos(i * 1.3));
    const g = new THREE.CircleGeometry(rr, 24).rotateX(-Math.PI / 2); b.add(g, grassM, At(x, y, z), false);
    const c = new THREE.ConeGeometry(rr, rr * 1.4, 10, 1, true); c.rotateX(Math.PI); c.translate(0, -rr * 0.7, 0); b.add(c, lam("isleRock", () => ({ color: "#7a5a4a" })), At(x, y, z, 0, i, 0));
    palm(b, x + 2, z, 1.6, 0.2, i);
    b.add(new THREE.OctahedronGeometry(2.2, 0).scale(0.7, 1.4, 0.7), glow("gem" + (i % 3), gemC[i % 3], 1.9), At(x - 3, y + 4, z + 1), false);
  }
  b.build(root);
};

/** the day BEACH (x + 400): sand, the sea to the horizon, a foam line, palms, the captain's rock, a half-buried chest */
export const buildBeach = (root: THREE.Object3D) => {
  const b = new Batch();
  const X = BEACH;
  b.add(quad(V(X - 60, 0, 30), V(X + 60, 0, 30), V(X + 60, 0, -7), V(X - 60, 0, -7), 120 / 3, 37 / 3), lam("sandM", () => ({ map: rep(sandTex(), 1, 1) })), undefined, false);
  b.add(quad(V(X - 60, 0.012, -6.4), V(X + 60, 0.012, -6.4), V(X + 60, 0.012, -7.1), V(X - 60, 0.012, -7.1)), lam("foam", () => ({ color: "#f4fbff" })), undefined, false);
  b.add(quad(V(X - 900, -0.05, -7), V(X + 900, -0.05, -7), V(X + 900, -0.05, -900), V(X - 900, -0.05, -900)), lam("seaM", () => ({ color: "#2aa7c4" })), undefined, false);
  b.add(quad(V(X - 60, -0.03, -7), V(X + 60, -0.03, -7), V(X + 60, -0.03, -30), V(X - 60, -0.03, -30)), lam("seaNear", () => ({ color: "#46c4cf" })), undefined, false);
  // palms
  palm(b, X - 5.2, -3.8, 1.0, 0.3, 0.4);
  palm(b, X + 8.5, -5.2, 1.1, 0.28, Math.PI - 0.5);
  palm(b, X - 9.5, -1.0, 0.95, 0.2, 0.8);
  palm(b, X + 10.5, 1.5, 1.0, 0.25, Math.PI);
  // the captain's rock: a big lumpy boulder (2.5 m) + two small ones
  const rk = lam("rockB", () => ({ color: "#8f8a9a" }));
  rockLump(b, ROCK[0], 1.0, ROCK[2], 1.55, 1.4, 1.15, rk, 3);
  rockLump(b, ROCK[0] - 1.4, 0.35, ROCK[2] + 0.5, 0.6, 0.5, 0.55, rk, 5);
  rockLump(b, ROCK[0] + 1.5, 0.3, ROCK[2] + 0.3, 0.5, 0.42, 0.5, rk, 7);
  // half-buried treasure chest: wood box, gold bands, lid tipped open a crack
  const [cx, , cz] = CHEST, wood = lam("chestWood", () => ({ color: "#8a5a34" })), gold = lam("gold", () => ({ color: "#e0b040" }));
  b.add(B(cx - 0.5, -0.1, cz - 0.32, cx + 0.5, 0.42, cz + 0.32), wood);
  for (const dx of [-0.36, 0.36]) b.add(B(cx + dx - 0.05, -0.1, cz - 0.335, cx + dx + 0.05, 0.43, cz + 0.335), gold);
  const lid = new THREE.CylinderGeometry(0.32, 0.32, 1.0, 16, 1, false, 0, Math.PI); lid.rotateZ(Math.PI / 2); lid.rotateX(-Math.PI / 2);
  b.add(lid, wood, At(cx, 0.44, cz - 0.02, -0.18, 0, 0));
  b.add(new THREE.BoxGeometry(0.12, 0.14, 0.04), gold, At(cx, 0.38, cz + 0.34));
  for (let i = 0; i < 5; i++) b.add(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 14), glow("coin", "#ffd84a", 1.3), At(cx + 0.6 + 0.12 * i, 0.012, cz + 0.3 - 0.07 * i, 0.2, 0, 0.1 * i), false);
  // sand mounds round the chest
  b.add(new THREE.SphereGeometry(0.7, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.3, 0.28, 0.9), lam("sandMound", () => ({ color: "#ecd29a" })), At(cx, 0, cz + 0.45));
  b.build(root);
};
void STAGE_FRONT; void ROCK;
