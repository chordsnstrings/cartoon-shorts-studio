// The beach-path short: the promenade (pavers, dunes, sand, sea, palms, pastel deco hotels, access road, path sign), our own
// round yellow robotaxi with an LED face, a 3D bicycle and the glowing digital fence. Static parts merge into batches.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, jit, grassHD, rep } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { PZ, RX, RW, HX, HZ, Face, V3 } from "./story";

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

export const cyl = (r0: number, r1: number, h: number, seg = 32) => { const g = new THREE.CylinderGeometry(r1, r0, h, seg); g.translate(0, h / 2, 0); return g; };
const At = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1));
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
/** a palm: a curved trunk of rings + 8 drooping fronds */
export const palm = (b: Batch, x: number, z: number, s: number, lean = 0.25, ry = 0) => {
  const trunk = [lam("palmTrunkA", () => ({ color: "#9a7048" })), lam("palmTrunkB", () => ({ color: "#80593a" }))];
  const leaf = [lam("palmLeafA", () => ({ color: "#4fa852", side: THREE.DoubleSide })), lam("palmLeafB", () => ({ color: "#3d9048", side: THREE.DoubleSide }))];
  const n = 9, H = 6.2 * s;
  let tx = 0, ty = 0;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, y = u * H, ox = lean * H * u * u;
    b.add(cyl(0.24 * s * (1 - 0.35 * u), 0.2 * s * (1 - 0.35 * u), H / n * 1.05, 10), trunk[i % 2], At(x + ox * Math.cos(ry), y - H / n / 2, z + ox * Math.sin(ry), 0, 0, -lean * 1.6 * u));
    tx = ox; ty = y;
  }
  const cx = x + tx * Math.cos(ry), cz = z + tx * Math.sin(ry), cy = ty + 0.2 * s;
  for (let k = 0; k < 11; k++) { // arching fronds: a tapered folded strip that rises, then droops
    const a = (k / 11) * Math.PI * 2 + ry, n2 = 6, L = (2.9 + 0.4 * Math.sin(k * 2.3)) * s, up = (0.75 + 0.35 * Math.sin(k * 1.7)) * s, ca = Math.cos(a), sa = Math.sin(a), pos: number[] = [];
    const at3 = (i: number, side: number) => { const v = i / n2, r = L * v * (1 - 0.12 * v), h = up * 1.9 * v - 2.9 * s * v * v, w = 0.46 * s * Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * v)) ** 0.7 * side; return [cx + ca * r - sa * w, cy + h - Math.abs(w) * 0.5, cz + sa * r + ca * w]; };
    for (let i = 0; i < n2; i++) for (const sd of [-1, 1]) { const p0 = at3(i, 0), p1 = at3(i + 1, 0), q0 = at3(i, sd), q1 = at3(i + 1, sd); const tri = sd > 0 ? [p0, q0, q1, p0, q1, p1] : [p0, q1, q0, p0, p1, q1]; for (const v of tri) pos.push(...v); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    b.add(g, leaf[k % 2]);
  }
  b.add(new THREE.SphereGeometry(0.32 * s, 10, 8), trunk[1], At(cx, cy - 0.1 * s, cz));
};
const sandTex = () => ctex("sand", 512, 512, (g, r) => {
  g.fillStyle = "#f1d9a4"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.10)" : "rgba(150,110,60,0.10)"; g.fillRect(r() * 512, r() * 512, 3, 3); }
  for (let i = 0; i < 14; i++) { g.strokeStyle = "rgba(190,150,90,0.22)"; g.lineWidth = 4; g.beginPath(); const y = r() * 512; g.moveTo(0, y); g.bezierCurveTo(170, y - 20, 340, y + 20, 512, y); g.stroke(); }
});const addParts = (g: THREE.Group, parts: [THREE.BufferGeometry, THREE.Material][]) => {
  for (const [geo, m] of parts) { const mesh = new THREE.Mesh(geo, m); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); }
};
const wheelSet = (g: THREE.Group, pts: [number, number][], r: number, w: number, hubCol = "#d9d6cf") => {
  const tyre = lam("tyre", () => ({ color: "#2b2f3a" })), hub = lam("hub" + hubCol, () => ({ color: hubCol }));
  const wheels: THREE.Group[] = [];
  for (const [x, z] of pts) {
    const wg = new THREE.Group();
    const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 20).rotateX(Math.PI / 2), tyre); t.castShadow = true;
    const h = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.48, r * 0.48, w + 0.02, 12).rotateX(Math.PI / 2), hub);
    const sp = new THREE.Mesh(new THREE.BoxGeometry(r * 0.75, r * 0.12, w + 0.03), lam("spoke", () => ({ color: "#8a8f99" })));
    wg.add(t, h, sp); wg.position.set(x, r, z); g.add(wg); wheels.push(wg);
  }
  return wheels;
};


// ---------------- the promenade ----------------
/** pavers: 6 m across (v) x 6 m along (u): warm cream with two coral wave bands */
const paveTex = () => ctex("pave", 1024, 1024, (g, r) => {
  for (let j = 0; j < 24; j++) for (let i = 0; i < 12; i++) {
    const w = 1024 / 12, h = 1024 / 24, x = i * w + (j % 2 ? w / 2 : 0), y = j * h, u = (x + w / 2) / 1024, v = (y + h / 2) / 1024;
    const wave = 0.5 + 0.13 * Math.sin(u * 6.283), on = Math.abs(v - wave) < 0.07 || Math.abs(v - wave - 0.2) < 0.025 || Math.abs(v - wave + 0.2) < 0.025;
    g.fillStyle = jit(r, on ? "#d98a70" : "#e6d3b4", 0.05, 3, 0.08); g.fillRect(x, y, w, h); if (x + w > 1024) g.fillRect(x - 1024, y, w, h);
    g.strokeStyle = "rgba(90,60,54,0.45)"; g.lineWidth = 2.5; g.strokeRect(x, y, w, h); if (x + w > 1024) g.strokeRect(x - 1024, y, w, h);
  }
});
const asphaltTex = () => ctex("asphalt", 512, 512, (g, r) => {
  g.fillStyle = "#5c5a66"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 700; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.07)"; g.fillRect(r() * 512, r() * 512, 5, 5); }
  g.fillStyle = "#eeeae0"; g.fillRect(20, 0, 10, 512); g.fillRect(482, 0, 10, 512); g.fillStyle = "#f2c94a"; g.fillRect(250, 60, 12, 200);
});
/** a pastel seaside deco hotel front: window bands, eyebrow ledges, a central fin (no lettering) */
const decoTex = (k: number, wall: string, trim: string) => ctex("deco" + k, 1024, 1024, (g, r) => {
  g.fillStyle = wall; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 20; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(90,60,60,0.04)"; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 120, 60, r() * 3, 0, 6.283); g.fill(); }
  const fl = 4, fh = 1024 / fl;
  for (let f = 0; f < fl; f++) {
    const y = f * fh;
    g.fillStyle = trim; g.fillRect(0, y + 40, 1024, 22); g.fillStyle = "rgba(60,40,60,0.35)"; g.fillRect(0, y + 62, 1024, 8);
    if (f === fl - 1) { // ground floor: porch openings
      for (let i = 0; i < 5; i++) { g.fillStyle = "#3c4a66"; g.fillRect(50 + i * 195, y + 92, 145, 164); g.fillStyle = "rgba(255,255,255,0.22)"; g.beginPath(); g.moveTo(70 + i * 195, y + 256); g.lineTo(110 + i * 195, y + 92); g.lineTo(135 + i * 195, y + 92); g.lineTo(95 + i * 195, y + 256); g.fill(); }
      continue;
    }
    for (let i = 0; i < 6; i++) {
      if (i === 2 || i === 3) continue;
      const x = 40 + i * 162; g.fillStyle = trim; g.fillRect(x - 8, y + 84, 138, 142); g.fillStyle = "#46587c"; g.fillRect(x, y + 92, 122, 126);
      g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(x + 10, y + 100, 30, 110); g.strokeStyle = trim; g.lineWidth = 7; g.beginPath(); g.moveTo(x + 61, y + 92); g.lineTo(x + 61, y + 218); g.moveTo(x, y + 155); g.lineTo(x + 122, y + 155); g.stroke();
    }
  }
  g.fillStyle = trim; g.fillRect(440, 0, 144, 770); g.fillStyle = wall; for (const x of [462, 503, 544]) g.fillRect(x, 0, 18, 750);
  for (let i = 0; i < 3; i++) { g.fillStyle = "#46587c"; g.beginPath(); g.arc(512, 150 + i * 210, 44, 0, 6.283); g.fill(); g.strokeStyle = trim; g.lineWidth = 10; g.stroke(); }
});
const hotel = (b: Batch, x0: number, w: number, z: number, h: number, k: number) => {
  const c = [["#f0b8b4", "#fff3e4"], ["#a8d8cc", "#fff3e4"], ["#f3dfae", "#e98f7a"], ["#b4cfe6", "#fffaf0"], ["#f2c49a", "#fff3e4"]][k % 5];
  const m = lam("decoM" + (k % 5), () => ({ map: decoTex(k % 5, c[0], c[1]) })), s = lam("decoS" + (k % 5), () => ({ color: c[0] })), t = lam("decoT" + (k % 5), () => ({ color: c[1] }));
  b.add(quad(V(x0 + w, 0, z), V(x0, 0, z), V(x0, h, z), V(x0 + w, h, z)), m);
  b.add(B(x0 + 0.02, 0, z + 0.02, x0 + w - 0.02, h, z + 12), s);
  b.add(quad(V(x0, 0, z), V(x0, 0, z + 12), V(x0, h, z + 12), V(x0, h, z)), m); b.add(quad(V(x0 + w, 0, z + 12), V(x0 + w, 0, z), V(x0 + w, h, z), V(x0 + w, h, z + 12)), m);
  b.add(B(x0 - 0.15, h, z - 0.15, x0 + w + 0.15, h + 0.35, z + 12.1), t);
  const cx = x0 + w / 2; b.add(B(cx - 1.0, h, z - 0.3, cx + 1.0, h + 2.6, z + 0.6), s); b.add(B(cx - 0.25, h, z - 0.7, cx + 0.25, h + 3.4, z + 0.2), t); // stepped fin
};
const dotSign = () => ctex("pathSign", 512, 512, (g) => {
  g.clearRect(0, 0, 512, 512); g.fillStyle = "#2f6fc0"; g.beginPath(); g.arc(256, 256, 250, 0, 6.283); g.fill(); g.strokeStyle = "#ffffff"; g.lineWidth = 18; g.beginPath(); g.arc(256, 256, 226, 0, 6.283); g.stroke();
  g.lineCap = "round"; g.lineJoin = "round"; g.fillStyle = "#ffffff"; g.strokeStyle = "#ffffff";
  g.beginPath(); g.arc(250, 104, 25, 0, 6.283); g.fill(); // walker
  const L = (p: number[][], w: number) => { g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  L([[250, 145], [246, 196]], 32); L([[246, 198], [272, 224], [276, 256]], 17); L([[246, 198], [232, 228], [208, 252]], 17); L([[252, 146], [286, 176], [306, 172]], 13); L([[244, 146], [214, 174], [206, 194]], 13);
  L([[90, 276], [422, 276]], 12); // divider
  g.lineWidth = 14; for (const x of [178, 334]) { g.beginPath(); g.arc(x, 384, 52, 0, 6.283); g.stroke(); } // bicycle
  L([[178, 384], [222, 322], [304, 322], [244, 384], [178, 384]], 12); L([[244, 384], [214, 306]], 12); L([[334, 384], [296, 300], [320, 296]], 12); L([[196, 304], [232, 304]], 14);
});
export const buildBeach = (root: THREE.Object3D) => {
  const b = new Batch(), X0 = -170, X1 = 190;
  const pave = lam("paveM", () => ({ map: rep(paveTex(), 1, 1) })), curb = lam("curb", () => ({ color: "#f0e6d2" }));
  b.add(floorQ(X0, X1, -PZ, PZ, 0, 6), pave, undefined, false);
  b.add(B(X0, 0, -PZ - 0.22, X1, 0.1, -PZ), curb);
  b.add(B(X0, 0, PZ, RX - RW, 0.1, PZ + 0.22), curb); b.add(B(RX + RW, 0, PZ, X1, 0.1, PZ + 0.22), curb);
  const sandM = lam("sandM", () => ({ map: rep(sandTex(), 1, 1) })), grass = lam("lawn", () => ({ map: rep(grassHD(), 1, 1) }));
  b.add(floorQ(X0, X1, -38, -PZ - 0.2, 0.0, 4), sandM, undefined, false);
  b.add(floorQ(X0, RX - RW, PZ + 0.2, 11, 0.02, 5), grass, undefined, false); b.add(floorQ(RX + RW, X1, PZ + 0.2, 11, 0.02, 5), grass, undefined, false);
  // the access road + its kerbs, a pale apron behind the hotels
  b.add(floorQ(RX - RW, RX + RW, PZ, 70, 0.005, 2 * RW), lam("asphaltM", () => ({ map: rep(asphaltTex(), 1, 1) })), undefined, false);
  for (const s of [-1, 1]) b.add(B(RX + s * RW - 0.12, 0, PZ, RX + s * RW + 0.12, 0.14, 70), curb);
  for (const s of [-1, 1]) b.add(floorQ(s < 0 ? RX - 40 : RX + RW, s < 0 ? RX - RW : RX + 40, 11, 70, 0.0, 4), lam("apron", () => ({ color: "#d8cdbb" })), undefined, false);
  // sea: shallow band, deep water, foam line
  b.add(floorQ(-900, 900, -46, -38, -0.03, 50), lam("seaNear", () => ({ color: "#5fcfd2" })), undefined, false);
  b.add(floorQ(-900, 900, -900, -46, -0.05, 50), lam("seaM", () => ({ color: "#2aa7c4" })), undefined, false);
  for (const [z, w] of [[-38, 0.7], [-42.5, 0.35], [-50, 0.4], [-62, 0.5], [-80, 0.7]]) for (let x = X0; x < X1; x += 14) b.add(floorQ(x + 3 * Math.sin(x + z), x + 10 + 3 * Math.cos(x * 2 + z), z - w, z + 0.3 * Math.sin(x), 0.01, 50), lam("foam", () => ({ color: "#f4fbff" })), undefined, false);
  // post-and-rope fence on the sea side (open at a beach exit), dune mounds with sea grass
  const post = lam("post", () => ({ color: "#b98a5c" })), rope = lam("rope", () => ({ color: "#efe0bd" }));
  for (let x = X0; x < X1; x += 2.4) {
    if (Math.abs(x - HX) < 3.4) continue;
    b.add(cyl(0.09, 0.08, 0.85, 8), post, At(x, 0, -PZ - 0.45));
    for (let i = 0; i < 4; i++) { const u0 = i / 4, u1 = (i + 1) / 4, s = (u: number) => 0.72 - 0.5 * u * (1 - u); if (Math.abs(x + 2.4 - HX) < 3.4) continue; const a = V(x + 2.4 * u0, s(u0), 0), c = V(x + 2.4 * u1, s(u1), 0), d = c.clone().sub(a); b.add(new THREE.CylinderGeometry(0.03, 0.03, d.length(), 6), rope, new THREE.Matrix4().compose(a.add(c).multiplyScalar(0.5).setZ(-PZ - 0.45), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); }
  }
  const blade = [lam("bladeA", () => ({ color: "#8fa850" })), lam("bladeB", () => ({ color: "#6f9448" }))], mound = lam("mound", () => ({ color: "#f0d9a6" }));
  for (let i = 0; i < 90; i++) {
    const x = X0 + 4 * i + 1.5 * Math.sin(i * 3.1), z = -6.2 - 1.6 * Math.abs(Math.sin(i * 1.7));
    if (Math.abs(x - HX) < 2 || (x > -8 && x < 10)) continue; // beach exit = where the taxi leaves over the sand
    b.add(new THREE.SphereGeometry(1.5, 14, 8, 0, 6.283, 0, 1.571).scale(1.5, 0.32, 0.9), mound, At(x, 0, z));
    for (let k = 0; k < 9; k++) { const g = new THREE.ConeGeometry(0.05, 0.75 + 0.3 * Math.sin(i + k), 4); g.translate(0, 0.35, 0); b.add(g, blade[k % 2], At(x + 0.9 * Math.cos(k * 2.4) * (0.3 + 0.08 * k), 0.36, z + 0.4 * Math.sin(k * 2.4), 0.3 * Math.sin(k * 2.4), 0, -0.35 * Math.cos(k * 2.4)), false); }
  }
  // palms both sides + round trees on the lawn, clear of the road mouth, the sign and the camera spots
  for (let i = 0; i < 42; i++) {
    const x = X0 + 4 + i * 8.6;
    if (Math.abs(x - RX) > 6 && Math.abs(x - HX) > 5) palm(b, x, 4.7 + 0.5 * Math.sin(i * 2), 1.05 + 0.15 * Math.sin(i * 1.3), 0.12 + 0.05 * Math.sin(i), i * 1.9);
    if (Math.abs(x + 4 - HX) > 4 && !(x > -10 && x < 8)) palm(b, x + 4, -4.9, 0.95 + 0.12 * Math.cos(i * 1.7), 0.14, i * 2.3 + 1);
    if (i % 2 && Math.abs(x + 4 - RX) > 7) tree(b, x + 4.2, 8.2, 0.85, i % 3);
  }
  palm(b, HX, HZ, 0.85, 0.02, 0.4); // the hiding palm
  // hotels along the lawn (a gap for the road) + a second, taller row behind
  let k = 0;
  for (let x = X0; x < X1; k++) {
    const w = 12 + (k % 3) * 2, h = 10.5 + ((k * 5) % 4) * 1.3;
    if (x + w > RX - 4.2 && x < RX + 4.2) { if (x < RX - 12) { hotel(b, x, RX - 4.4 - x, 11.5, h, k); } x = RX + 4.4; continue; }
    hotel(b, x, w, 11.5, h, k); x += w + 0.8;
  }
  for (let i = 0; i < 12; i++) { const x = X0 + i * 31 + 5; if (Math.abs(x + 8 - RX) < 16) continue; hotel(b, x, 16, 44, 26 + 7 * Math.sin(i * 2.2), i + 2); }
  // the path sign (walker over bicycle) beside the road mouth
  b.add(cyl(0.06, 0.06, 2.5, 10), lam("signPole", () => ({ color: "#8a8f99" })), At(SIGN[0], 0, SIGN[2]));
  b.build(root);
  const sm = new THREE.MeshBasicMaterial({ map: dotSign(), alphaTest: 0.5, side: THREE.DoubleSide }), sg = new THREE.Mesh(new THREE.CircleGeometry(0.52, 40), sm);
  sg.position.set(SIGN[0] + 0.08, 2.45, SIGN[2]); sg.rotation.y = Math.PI / 2 + 0.1; root.add(sg);
  // beach umbrella (striped) + towel + sandcastle for the sand shot
  for (const [ux, uz, c0] of [[UMB[0], UMB[2], "#e2453c"], [-9, -27, "#3a8ee8"], [12, -30, "#f2c43a"], [-22, -24, "#e2453c"], [40, -26, "#2fa39a"], [60, -22, "#e2453c"], [78, -28, "#3a8ee8"]] as const) {
    const u = new Batch();
    u.add(cyl(0.04, 0.04, 2.5, 8), lam("umbPole", () => ({ color: "#f4f1ea" })), At(ux, 0, uz));
    for (let i = 0; i < 10; i++) { const g = new THREE.ConeGeometry(1.5, 0.62, 3, 1, true, (i / 10) * 6.283, 0.6283); u.add(g, lam("umb" + (i % 2 ? c0 : "w"), () => ({ color: i % 2 ? c0 : "#fff6e8", side: THREE.DoubleSide })), At(ux, 2.55, uz)); }
    u.build(root);
  }
  const c = new Batch(), cs = lam("castle", () => ({ color: "#e0b878" }));
  const [cx, , cz] = CASTLE;
  c.add(cyl(0.85, 0.75, 0.35, 16), cs, At(cx, 0, cz)); c.add(cyl(0.34, 0.3, 0.95, 12), cs, At(cx, 0.2, cz)); c.add(new THREE.ConeGeometry(0.36, 0.35, 12), cs, At(cx, 1.3, cz));
  for (let i = 0; i < 4; i++) { const a = 0.6 + i * 1.571; c.add(cyl(0.18, 0.16, 0.65, 10), cs, At(cx + 0.58 * Math.cos(a), 0.1, cz + 0.58 * Math.sin(a))); c.add(new THREE.ConeGeometry(0.2, 0.22, 10), cs, At(cx + 0.58 * Math.cos(a), 0.85, cz + 0.58 * Math.sin(a))); }
  c.add(cyl(0.015, 0.015, 0.5, 6), lam("umbPole", () => ({ color: "#f4f1ea" })), At(cx, 1.4, cz)); c.add(B(cx, 1.7, cz - 0.01, cx + 0.3, 1.9, cz + 0.01), lam("flagRed", () => ({ color: "#e2453c" })));
  c.build(root);
};
export const SIGN: V3 = [-12.6, 0, 3.75], UMB: V3 = [3.69, 0, -12.37], CASTLE: V3 = [5.5, 0, -14.0];

// ---------------- the robotaxi: our own round two-seat pod ----------------
const faceTex = (f: Face) => ctex("led" + f, 512, 160, (g) => {
  g.fillStyle = "#1d2233"; g.fillRect(0, 0, 512, 160);
  g.strokeStyle = "#7ff6ff"; g.fillStyle = "#7ff6ff"; g.lineWidth = 15; g.lineCap = "round";
  const eye = (x: number, s: number) => {
    const A = (y: number, r: number, a0: number, a1: number) => { g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); };
    if (f === "happy") A(84, 30, Math.PI * 1.1, Math.PI * 1.9);
    else if (f === "neutral") { g.beginPath(); g.ellipse(x, 72, 20, 28, 0, 0, 6.283); g.fill(); }
    else if (f === "shock") { A(72, 34, 0, 6.283); g.beginPath(); g.arc(x, 72, 10, 0, 6.283); g.fill(); }
    else if (f === "up") { A(72, 34, 0, 6.283); g.beginPath(); g.arc(x, 54, 13, 0, 6.283); g.fill(); }
    else if (f === "sad") { g.beginPath(); g.ellipse(x, 82, 17, 22, 0, 0, 6.283); g.fill(); g.beginPath(); g.moveTo(x - 26 * s, 50); g.lineTo(x + 26 * s, 32); g.stroke(); }
    else if (f === "blink" || (f === "wink" && s > 0)) { g.beginPath(); g.moveTo(x - 26, 74); g.lineTo(x + 26, 74); g.stroke(); }
    else if (f === "wink") { g.beginPath(); g.ellipse(x, 72, 20, 28, 0, 0, 6.283); g.fill(); }
    else { g.fillStyle = "#ff8fb0"; g.beginPath(); g.moveTo(x, 112); g.bezierCurveTo(x - 62, 62, x - 34, 22, x, 54); g.bezierCurveTo(x + 34, 22, x + 62, 62, x, 112); g.fill(); g.fillStyle = "#7ff6ff"; }
  };
  eye(120, 1); eye(392, -1);
  g.lineWidth = 13; g.beginPath();
  if (f === "happy" || f === "love" || f === "wink") g.arc(256, 84, 34, 0.15 * Math.PI, 0.85 * Math.PI);
  else if (f === "sad") g.arc(256, 134, 30, 1.2 * Math.PI, 1.8 * Math.PI);
  else if (f === "shock" || f === "up") g.ellipse(256, 106, 15, 19, 0, 0, 6.283);
  else { g.moveTo(232, 106); g.lineTo(280, 106); }
  g.stroke();
});
export const FACES: Face[] = ["happy", "neutral", "shock", "sad", "up", "wink", "love", "blink"];
/** side profile extruded across z with a rounded bevel */
const pod = (pts: [number, number][], halfW: number, bev = 0.1) => {
  const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: 2 * (halfW - bev), bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.7, bevelSegments: 4, curveSegments: 6 });
  g.translate(0, 0, -(halfW - bev)); return g;
};
export const makeTaxi = () => {
  const g = new THREE.Group();
  const body = lam("taxiBody", () => ({ color: "#f2bd3c", side: THREE.DoubleSide })), dark = lam("taxiDark", () => ({ color: "#2b2d36" })), cream = lam("taxiCream", () => ({ color: "#fff6e4" })), seat = lam("taxiSeat", () => ({ color: "#4a8f9a" }));
  const bx = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => boxGeo(V(x0, y0, z0), V(x1, y1, z1), 0, true);
  const bar = (x0: number, y0: number, x1: number, y1: number, z: number, w = 0.1) => { const d = Math.hypot(x1 - x0, y1 - y0); return new THREE.BoxGeometry(w, d, 0.09).applyMatrix4(At((x0 + x1) / 2, (y0 + y1) / 2, z, 0, 0, Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2)); };
  const curveP: [number, number][] = [[-1.6, 0.34], [1.62, 0.34], [1.76, 0.46], [1.76, 0.7], [1.6, 0.8], [0.9, 0.86], [-1.35, 0.9], [-1.66, 0.82], [-1.76, 0.6], [-1.74, 0.44]];
  const roof: [number, number][] = [[-1.2, 1.62], [0.32, 1.62], [0.22, 1.72], [-0.2, 1.77], [-0.85, 1.77], [-1.15, 1.71]];
  const parts: [THREE.BufferGeometry, THREE.Material][] = [
    [pod(curveP, 0.86), body], [pod(roof, 0.74, 0.08), body],
    [bx(-1.5, 0.3, -0.8, 1.6, 0.36, 0.8), dark],
    [bx(-0.75, 0.9, -0.7, -0.1, 1.0, 0.7), seat], // seat cushions + two separate backs with headrests (nobody in them)
    [new THREE.SphereGeometry(0.2, 16, 10).scale(1, 0.8, 1).translate(-0.4, 1.9, 0), dark], // roof sensor
    [bx(-0.08, 1.8, -0.3, 0.1, 1.98, 0.3), cream], // blank taxi light
  ];
  for (const z of [-0.36, 0.36]) parts.push([bx(-0.92, 0.98, z - 0.27, -0.76, 1.38, z + 0.27), seat], [bx(-0.9, 1.4, z - 0.15, -0.78, 1.56, z + 0.15), seat]);
  for (const s of [-1, 1]) parts.push([bar(0.98, 0.84, 0.32, 1.66, s * 0.74), body], [bar(-1.42, 0.86, -1.14, 1.66, s * 0.74, 0.16), body], [bar(-0.3, 0.88, -0.36, 1.66, s * 0.76, 0.08), body]);
  // checker band along each side
  for (const s of [-1, 1]) for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) parts.push([bx(-1.04 + i * 0.13, 0.6 + j * 0.1, s > 0 ? 0.855 : -0.875, -0.91 + i * 0.13, 0.7 + j * 0.1, s > 0 ? 0.875 : -0.855), (i + j) % 2 ? dark : cream]);
  addParts(g, parts);
  const fm = new THREE.MeshBasicMaterial({ map: faceTex("happy") }); fm.color.setScalar(1.15);
  addParts(g, [[bx(1.74, 0.4, -0.62, 1.83, 0.82, 0.62), dark]]);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.375), fm); face.position.set(1.84, 0.61, 0); face.rotation.y = Math.PI / 2; g.add(face);
  for (const z of [-0.75, 0.75]) { const hl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), glow("taxiHead", "#fff6d0", 1.7)); hl.position.set(1.72, 0.62, z * 0.99); g.add(hl); const tl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.26), glow("taxiTail", "#ff3a2a", 1.5)); tl.position.set(-1.8, 0.64, z * 0.85); g.add(tl); }
  // light see-through windscreen + rear glass (no ink, so the empty seats read)
  const gl = new THREE.MeshBasicMaterial({ color: "#bfe8ff", transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide });
  for (const q4 of [quad(V(0.98, 0.86, 0.7), V(0.98, 0.86, -0.7), V(0.34, 1.62, -0.7), V(0.34, 1.62, 0.7)), quad(V(-1.42, 0.9, -0.7), V(-1.42, 0.9, 0.7), V(-1.14, 1.62, 0.7), V(-1.14, 1.62, -0.7))]) { const m = new THREE.Mesh(q4, gl); m.layers.set(NOINK); m.renderOrder = 2; g.add(m); }
  const wheels = wheelSet(g, [[-1.12, 0.78], [-1.12, -0.78], [1.12, 0.78], [1.12, -0.78]], 0.34, 0.24, "#fff6e4");
  return { g, wheels, fm, faces: Object.fromEntries(FACES.map((f) => [f, faceTex(f)])) as Record<Face, THREE.CanvasTexture> };
};
/** a red city bicycle: front toward +x, 1.25x life size to match the cartoon cast */
export const makeBike = () => {
  const g = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(1.22); g.add(inner);
  const red = lam("bikeRed", () => ({ color: "#e2453c" })), dark = lam("tyre", () => ({ color: "#2b2f3a" })), chrome = lam("chrome", () => ({ color: "#c9ccd6" })), tan = lam("saddle", () => ({ color: "#8a5a34" }));
  const tube = (a: number[], c: number[], r: number, m: THREE.Material) => { const A = V(a[0], a[1], a[2]), C = V(c[0], c[1], c[2]), d = C.clone().sub(A); const me = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), m); me.position.copy(A.add(C).multiplyScalar(0.5)); me.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); me.castShadow = true; inner.add(me); };
  tube([-0.52, 0.34, 0], [-0.12, 0.3, 0], 0.028, red); tube([-0.52, 0.34, 0], [-0.22, 0.72, 0], 0.024, red); tube([-0.12, 0.3, 0], [-0.25, 0.8, 0], 0.032, red);
  tube([-0.12, 0.3, 0], [0.36, 0.66, 0], 0.036, red); tube([-0.22, 0.7, 0], [0.34, 0.76, 0], 0.032, red); tube([0.33, 0.82, 0], [0.52, 0.34, 0], 0.03, red); tube([0.33, 0.8, 0], [0.29, 0.94, 0], 0.026, chrome);
  tube([0.29, 0.94, -0.27], [0.29, 0.94, 0.27], 0.022, chrome); tube([0.29, 0.94, 0.27], [0.16, 0.93, 0.3], 0.03, tan); tube([0.29, 0.94, -0.27], [0.16, 0.93, -0.3], 0.03, tan);
  const sd = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 8).scale(1.2, 0.4, 0.75), tan); sd.position.set(-0.27, 0.83, 0); sd.castShadow = true; inner.add(sd);
  addParts(inner, [[boxGeo(V(0.42, 0.66, -0.17), V(0.68, 0.88, 0.17), 0, true), lam("basket", () => ({ color: "#d9a860" }))]]);
  const wheels: THREE.Group[] = [];
  for (const x of [-0.52, 0.52]) {
    const w = new THREE.Group(); w.position.set(x, 0.34, 0);
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.035, 10, 36), dark); t.castShadow = true; w.add(t);
    for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.6, 5), chrome); s.rotation.z = (i * Math.PI) / 4; w.add(s); }
    w.add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 10).rotateX(Math.PI / 2), chrome)); inner.add(w); wheels.push(w);
  }
  return { g, wheels };
};
/** the digital fence: glowing posts + see-through grid panels along the path edge and across the road mouth; scale.y = height */
const fenceTex = () => ctex("fenceGrid", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256); g.fillStyle = "rgba(90,235,255,0.06)"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(170,250,255,0.95)"; g.lineWidth = 9; for (const v of [4, 128, 252]) { g.beginPath(); g.moveTo(0, v); g.lineTo(256, v); g.stroke(); g.beginPath(); g.moveTo(v, 0); g.lineTo(v, 256); g.stroke(); }
});
export const makeFence = () => {
  const g = new THREE.Group();
  const pm = new THREE.MeshBasicMaterial({ map: rep(fenceTex(), 1, 1), transparent: true, depthWrite: false, side: THREE.DoubleSide, color: new THREE.Color(1.1, 1.25, 1.3) });
  for (let x = RX - 15; x < RX + 15; x += 3) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.5), pm); const uv = p.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 2);
    p.position.set(x + 1.5, 0.75, PZ + 0.1); p.layers.set(NOINK); p.renderOrder = 2; g.add(p);
    const q = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 10), glow("fencePost", "#7ff6ff", 1.9)); q.position.set(x, 0.8, PZ + 0.1); g.add(q);
  }
  return { g, pm };
};
