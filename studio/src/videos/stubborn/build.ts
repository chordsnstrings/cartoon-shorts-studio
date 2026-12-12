// The place of the stubborn short: a city plaza in Shenzhen (paving, a red running track with a finish gate, a boxing ring,
// a blue mat for the knock-over test, crowd barriers, palms, glass towers and a big LED screen). Boxes, cylinders and painted
// lit and inked by the world ink pass. Static geometry is merged per material; the pads are a separate group (world.ts).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, jit, grassHD, rep, water, facadeHD, roofHD, cloudHD } from "./paint";
import { twoTone } from "./shade";
import { TRACK, RING, MAT, SCREEN } from "./story";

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


// ======================= the plaza =======================
const paving = () => ctex("plazaPave", 512, 512, (g, r) => {
  const n = 4, t = 512 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = jit(r, (i + j) % 3 ? "#d6d0c4" : "#cbc4b6", 0.04, 3, 0.08); g.fillRect(i * t, j * t, t, t); }
  for (let i = 0; i < 300; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)"; g.fillRect(r() * 512, r() * 512, 3, 3); }
  g.strokeStyle = "rgba(70,58,66,0.45)"; g.lineWidth = 3;
  for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * t, 0); g.lineTo(i * t, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * t); g.lineTo(512, i * t); g.stroke(); }
});
const trackTex = () => ctex("trackRed", 512, 512, (g, r) => {
  g.fillStyle = "#c4543f"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(60,10,10,0.07)"; g.fillRect(r() * 512, r() * 512, 3, 3); }
});
const windows = (key: string, glass: string, frame: string, cols: number, rows: number) => ctex(key, 512, 1024, (g, r) => {
  g.fillStyle = frame; g.fillRect(0, 0, 512, 1024);
  const cw = 512 / cols, rh = 1024 / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    g.fillStyle = jit(r, glass, 0.08, 4, 0.1); g.fillRect(i * cw + 5, j * rh + 6, cw - 10, rh - 12);
    if (r() < 0.3) { g.fillStyle = "rgba(255,255,255,0.22)"; g.fillRect(i * cw + 5, j * rh + 6, (cw - 10) * 0.35, rh - 12); }
  }
});
/** the LED screen picture: a big friendly robot face on deep blue with equaliser bars (no text) */
export const screenTex = () => ctex("ledRobot", 1024, 576, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 576); gr.addColorStop(0, "#1b2a6b"); gr.addColorStop(1, "#3a1f6b"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 576);
  g.fillStyle = "#eef1f5"; g.beginPath(); g.roundRect(352, 90, 320, 300, 120); g.fill();
  g.fillStyle = "#2b2733"; g.beginPath(); g.roundRect(392, 170, 240, 140, 60); g.fill();
  g.fillStyle = "#9ff6ff"; g.beginPath(); g.ellipse(462, 236, 20, 28, 0, 0, 6.283); g.ellipse(562, 236, 20, 28, 0, 0, 6.283); g.fill();
  g.strokeStyle = "#9ff6ff"; g.lineWidth = 12; g.beginPath(); g.arc(512, 262, 36, 0.3, 2.84); g.stroke();
  g.fillStyle = "#3a8ee8"; g.fillRect(400, 400, 224, 40);
  const bars = ["#ff5a8a", "#ffd84a", "#5fe0c0", "#3a8ee8"];
  for (let i = 0; i < 12; i++) { const h = 60 + ((i * 53) % 140); g.fillStyle = bars[i % 4]; g.fillRect(40 + i * 22, 540 - h, 14, h); g.fillRect(984 - i * 22 - 14, 540 - h, 14, h); }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(255,255,255,0.5)"; g.beginPath(); g.arc((i * 211) % 1024, (i * 97) % 300, 3, 0, 6.283); g.fill(); }
});
const palm = (b: Batch, x: number, z: number, s: number, k = 0) => {
  const trunk = lam("palmTrunk", () => ({ color: "#9a7a58" })), leafA = lam("palmLeafA", () => ({ color: "#3f8f4a" })), leafB = lam("palmLeafB", () => ({ color: "#5aa85a" }));
  const h = 5.2 * s, bend = 0.25 * s * (k % 2 ? 1 : -1);
  for (let i = 0; i < 6; i++) { const y = (i / 6) * h, dx = bend * (i / 6) ** 2; b.add(cyl(0.2 * s - i * 0.012 * s, 0.19 * s - i * 0.012 * s, h / 6 + 0.02, 10), trunk, At(x + dx, y, z)); }
  const top = V(x + bend, h, z);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + k, g = new THREE.BoxGeometry(2.4 * s, 0.06 * s, 0.55 * s); g.translate(1.2 * s, 0, 0);
    b.add(g, i % 2 ? leafA : leafB, new THREE.Matrix4().compose(top, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a, -0.45, "YXZ")), V(1, 1, 1)));
  }
  b.add(new THREE.SphereGeometry(0.32 * s, 10, 8), lam("palmNut", () => ({ color: "#7a5a32" })), At(top.x, top.y - 0.1, top.z));
};
const tower = (b: Batch, x0: number, z0: number, w: number, d: number, h: number, k: number) => {
  const glassC = ["#7fa6cf", "#8fb8d8", "#6f95c4", "#9fc0d8"][k % 4], frameC = ["#e8ecf0", "#d9dde6", "#c9d0dc", "#eef0f2"][k % 4];
  const tex = windows("tw" + k, glassC, frameC, 4 + (k % 3), 8 + (k % 4));
  const m = lam("towerM" + k, () => ({ map: rep(tex, 1, 1) }));
  const geo = boxGeo(V(x0, 0, z0), V(x0 + w, h, z0 + d), 0);
  // tile the facade every ~6 m wide x 12 m high
  const uv = geo.attributes.uv as THREE.BufferAttribute, pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) { const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i); const nx = Math.abs(px - x0) < 1e-3 || Math.abs(px - x0 - w) < 1e-3; uv.setXY(i, (nx ? pz : px) / 6, py / 12); }
  b.add(geo, m);
  b.add(B(x0 - 0.2, h, z0 - 0.2, x0 + w + 0.2, h + 0.6, z0 + d + 0.2), lam("towerCap", () => ({ color: "#5a6478" })));
};
export const buildPlaza = (root: THREE.Object3D) => {
  const b = new Batch();
  const pave = lam("paveM", () => ({ map: rep(paving(), 1, 1) }));
  b.add(floorQ(-150, 150, -150, 150, 0, 4), pave, undefined, false);
  // ---- the running track (two lanes along x), white lane lines, start line, chequered finish strip ----
  const T0 = TRACK, hw = T0.w / 2, white = lam("lineW", () => ({ color: "#f4f1ea" }));
  b.add(floorQ(T0.x0, T0.x1, T0.z - hw, T0.z + hw, 0.01, 4), lam("trackM", () => ({ map: rep(trackTex(), 1, 1) })), undefined, false);
  for (const z of [T0.z - hw + 0.06, T0.z, T0.z + hw - 0.06]) b.add(floorQ(T0.x0, T0.x1, z - 0.04, z + 0.04, 0.018, 4), white, undefined, false);
  b.add(floorQ(T0.start - 0.08, T0.start + 0.08, T0.z - hw, T0.z + hw, 0.02, 4), white, undefined, false);
  const blk = lam("checkB", () => ({ color: "#2b2733" }));
  for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) b.add(floorQ(T0.fin - 0.2 + j * 0.2, T0.fin + j * 0.2, T0.z - hw + i * 0.2, T0.z - hw + (i + 1) * 0.2, 0.021, 4), (i + j) % 2 ? blk : white, undefined, false);
  // finish posts (the tape is an fx card in cast.ts) + a soft inflatable arch over the finish
  const arch = lam("archRed", () => ({ color: "#e8483c" })), archY = lam("archYel", () => ({ color: "#f2c43a" }));
  for (const s of [-1, 1]) {
    b.add(cyl(0.45, 0.4, 3.4, 16), arch, At(T0.fin, 0, T0.z + s * (hw + 0.6)));
    b.add(cyl(0.47, 0.47, 0.25, 16), archY, At(T0.fin, 1.4, T0.z + s * (hw + 0.6)));
  }
  const tor = new THREE.TorusGeometry(hw + 0.6, 0.42, 12, 32, Math.PI); b.add(tor, arch, At(T0.fin, 3.3, T0.z, 0, Math.PI / 2, 0));
  // ---- crowd barriers along the back of the track and around the test areas (white rails, blue panels) ----
  const rail = lam("barrierRail", () => ({ color: "#eef0f2" })), panel = lam("barrierPanel", () => ({ color: "#3a78d8" }));
  const barrier = (x0: number, x1: number, z: number) => {
    b.add(B(x0, 0.95, z - 0.03, x1, 1.02, z + 0.03), rail); b.add(B(x0, 0.3, z - 0.02, x1, 0.85, z + 0.02), panel);
    for (let x = x0; x <= x1 + 1e-3; x += 2) b.add(B(x - 0.03, 0, z - 0.03, x + 0.03, 1.0, z + 0.03), rail);
  };
  barrier(-38, 38, T0.z - 3.0);
  // ---- the boxing ring ----
  const [rx, , rz] = RING.p, R = RING.s / 2, dk = RING.deck;
  b.add(B(rx - R, 0, rz - R, rx + R, dk - 0.06, rz + R), lam("ringSkirt", () => ({ color: "#c0353a" })));
  b.add(B(rx - R - 0.08, dk - 0.06, rz - R - 0.08, rx + R + 0.08, dk, rz + R + 0.08), lam("ringMat", () => ({ color: "#3a78d8" })));
  b.add(B(rx - R + 0.12, dk, rz - R + 0.12, rx + R - 0.12, dk + 0.005, rz + R - 0.12), lam("ringMatIn", () => ({ color: "#4a8ae8" })), undefined, false);
  const postR = lam("postRed", () => ({ color: "#e8483c" })), postB = lam("postBlue", () => ({ color: "#2f5fc2" }));
  const ropeM = [lam("ropeW", () => ({ color: "#f4f1ea" })), lam("ropeR", () => ({ color: "#e8483c" })), lam("ropeW", () => ({ color: "#f4f1ea" }))];
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz], i) => b.add(cyl(0.08, 0.08, 1.45, 12), i % 2 ? postB : postR, At(rx + sx * R, dk, rz + sz * R)));
  for (let k = 0; k < 3; k++) {
    const y = dk + 0.45 + k * 0.38, m = ropeM[k];
    b.add(B(rx - R, y - 0.025, rz - R - 0.025, rx + R, y + 0.025, rz - R + 0.025), m, undefined, false);
    b.add(B(rx - R - 0.025, y - 0.025, rz - R, rx - R + 0.025, y + 0.025, rz + R), m, undefined, false);
    b.add(B(rx + R - 0.025, y - 0.025, rz - R, rx + R + 0.025, y + 0.025, rz + R), m, undefined, false);
    // the front ropes only on the far half of the frame (the lens looks over a low front rope)
    if (k === 0) b.add(B(rx - R, y - 0.025, rz + R - 0.025, rx + R, y + 0.025, rz + R + 0.025), m, undefined, false);
  }
  // ---- the blue foam mat for the knock-over test ----
  const [mx, , mz] = MAT.p, mw = MAT.w / 2;
  b.add(B(mx - mw, 0, mz - mw, mx + mw, 0.1, mz + mw), lam("matSide", () => ({ color: "#2f5fc2" })));
  b.add(B(mx - mw + 0.06, 0.1, mz - mw + 0.06, mx + mw - 0.06, 0.105, mz + mw - 0.06), lam("matTop", () => ({ color: "#4a8ae8" })), undefined, false);
  // ---- big LED screen on a frame, behind the track ----
  const S = SCREEN;
  b.add(B(S.x - S.w / 2 - 0.5, 0, S.z - 1.2, S.x + S.w / 2 + 0.5, S.y + S.h / 2 + 0.5, S.z - 0.2), lam("screenFrame", () => ({ color: "#2b2f3a" })));
  b.add(quad(V(S.x - S.w / 2, S.y - S.h / 2, S.z - 0.18), V(S.x + S.w / 2, S.y - S.h / 2, S.z - 0.18), V(S.x + S.w / 2, S.y + S.h / 2, S.z - 0.18), V(S.x - S.w / 2, S.y + S.h / 2, S.z - 0.18)),
    glow("ledM", "#ffffff", 1.25, screenTex()), undefined, false);
  // ---- palms + planters ----
  const planter = lam("planter", () => ({ color: "#b9b2a4" }));
  for (let x = -36; x <= 36; x += 12) { palm(b, x + 3, T0.z - 6.5, 1.0, Math.round(x)); b.add(cyl(0.8, 0.8, 0.5, 16), planter, At(x + 3, 0, T0.z - 6.5)); }
  for (let x = -34; x <= 34; x += 17) { palm(b, x, 16, 1.1, Math.round(x) + 3); b.add(cyl(0.8, 0.8, 0.5, 16), planter, At(x, 0, 16)); }
  // ---- glass towers around the plaza ----
  let k = 0;
  for (let x = -110; x < 110; x += 26) { const h = 40 + ((k * 37) % 70); tower(b, x, -60 - ((k * 13) % 25), 18 + (k % 3) * 4, 16, h, k); k++; }
  for (let x = -90; x < 90; x += 34) { const h = 18 + ((k * 23) % 20); tower(b, x, -36 - (k % 2) * 6, 14, 10, h, k); k++; }
  for (const s of [-1, 1]) for (let z = -30; z < 40; z += 24) { const h = 22 + ((k * 31) % 40); tower(b, s > 0 ? 58 : -72, z, 14, 16, h, k); k++; }
  for (let x = -80; x < 80; x += 30) { const h = 26 + ((k * 29) % 40); tower(b, x, 40, 18, 14, h, k); k++; }
  b.build(root);
};
/** the finish tape: two halves hinged at the arch posts (z = -/+ (hw + 0.6)); world.ts swings them open after TAPE_T */
export const TAPE_L = new THREE.Group(), TAPE_R = new THREE.Group();
export const buildTape = (root: THREE.Object3D) => {
  const hw = TRACK.w / 2 + 0.6, wm = lam("tapeW", () => ({ color: "#f4f1ea" })), rm = lam("tapeR", () => ({ color: "#e8483c" }));
  for (const [g, s] of [[TAPE_L, -1], [TAPE_R, 1]] as const) {
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.07, hw).translate(0, 0, -s * hw / 2), wm);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.022, hw).translate(0, 0, -s * hw / 2), rm);
    g.add(a, b2); g.position.set(TRACK.fin, 1.15, TRACK.z + s * hw); root.add(g);
  }
};
