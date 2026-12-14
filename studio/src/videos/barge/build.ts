// The places of the catch short (pad + sea); helpers from the satellite short, built from boxes, cylinders and painted Canvas2D textures (two-tone lit, inked by
// the world ink pass): launch pad, radiation lab, clean room, mission control, Arctic ground station, park.
// Static geometry is merged per material; the Earth, rocket, beam and other moving parts are built in world.ts.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, jit, grassHD, rep } from "./paint";
import { twoTone } from "./shade";
import { OCEAN, PORT, LAND, PAD, HANG_X, QUAY_Z, ROAD_Z } from "./story";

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
const snowTex = () => ctex("snow", 1024, 1024, (g, r) => {
  g.fillStyle = "#eef2fa"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 70; i++) { g.fillStyle = r() > 0.5 ? "rgba(200,212,240,0.35)" : "rgba(255,255,255,0.5)"; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 60 + r() * 160, 14 + r() * 30, r() * 0.4, 0, 6.283); g.fill(); }
  g.strokeStyle = "rgba(170,186,225,0.45)"; g.lineWidth = 3;
  for (let i = 0; i < 90; i++) { const x = r() * 1024, y = r() * 1024; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 30, y - 6, x + 70 + r() * 40, y); g.stroke(); }
});
const rockSnowTex = () => ctex("rockSnow", 1024, 512, (g, r) => {
  g.fillStyle = "#6f6a7a"; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 26; i++) { // snow streaks down from the top
    const x = r() * 1024, w = 30 + r() * 90, h = 160 + r() * 300;
    g.fillStyle = "#f2f5fb"; g.beginPath(); g.moveTo(x - w, 0); g.lineTo(x + w, 0); g.lineTo(x + w * 0.2, h); g.lineTo(x - w * 0.3, h * 0.8); g.fill();
  }
  g.fillStyle = "#f2f5fb"; g.fillRect(0, 0, 1024, 70);
  g.fillStyle = "#e8edf8"; g.fillRect(0, 430, 1024, 82);
});
const sandTex = () => ctex("scrub", 1024, 1024, (g, r) => {
  g.fillStyle = "#c9b37e"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 220; i++) { g.fillStyle = r() > 0.4 ? "rgba(110,140,70,0.55)" : "rgba(220,200,150,0.5)"; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 10 + r() * 40, 6 + r() * 18, 0, 0, 6.283); g.fill(); }
});
const concreteTex = () => ctex("concrete", 512, 512, (g, r) => {
  g.fillStyle = "#c7c4bd"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 400; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.07)"; g.fillRect(r() * 512, r() * 512, 4, 4); }
  g.strokeStyle = "rgba(60,50,60,0.5)"; g.lineWidth = 3; g.strokeRect(0, 0, 512, 512);
});
const panelTex = () => ctex("solarPanel", 512, 512, (g) => {
  g.fillStyle = "#2f56b8"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#7d9cf0"; g.lineWidth = 5;
  for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(i * 512 / 6, 0); g.lineTo(i * 512 / 6, 512); g.stroke(); }
  for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
  g.fillStyle = "rgba(255,255,255,0.18)"; g.beginPath(); g.moveTo(0, 0); g.lineTo(240, 0); g.lineTo(0, 300); g.fill();
  g.strokeStyle = "#d7dbe3"; g.lineWidth = 18; g.strokeRect(0, 0, 512, 512);
});
const consoleTex = () => ctex("console", 512, 256, (g, r) => {
  g.fillStyle = "#2c3346"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 30; i++) { g.fillStyle = ["#7ff6ff", "#9dff8a", "#ffd24a", "#ff7a6a"][Math.floor(r() * 4)]; g.beginPath(); g.arc(30 + (i % 10) * 48, 60 + Math.floor(i / 10) * 60, 9, 0, 6.283); g.fill(); }
  g.fillStyle = "#4a5574"; g.fillRect(40, 200, 430, 26);
});
/** monitor screen: orbit lines and a little satellite glyph (no text) */
const screenTex = (key: string, hue: string) => ctex(key, 512, 320, (g, r) => {
  g.fillStyle = "#0f2244"; g.fillRect(0, 0, 512, 320);
  g.strokeStyle = hue; g.lineWidth = 4;
  g.beginPath(); for (let x = 0; x <= 512; x += 8) { const y = 160 + 70 * Math.sin(x / 512 * 6.283 + r()); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  g.globalAlpha = 0.4; for (let i = 0; i < 6; i++) { g.fillRect(20, 20 + i * 14, 60 + r() * 120, 6); } g.globalAlpha = 1;
  g.fillStyle = hue; g.fillRect(380, 40, 40, 26); g.fillRect(352, 48, 24, 10); g.fillRect(424, 48, 24, 10);
});
/** the big wall screen: Earth disc + orbit ellipse (the moving dot is a separate glow mesh) */
export const wallScreenTex = () => ctex("wallScreen", 1024, 576, (g) => {
  g.fillStyle = "#0b1a3a"; g.fillRect(0, 0, 1024, 576);
  g.strokeStyle = "rgba(120,180,255,0.18)"; g.lineWidth = 2;
  for (let x = 0; x < 1024; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 576); g.stroke(); }
  for (let y = 0; y < 576; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  const gr = g.createRadialGradient(470, 260, 20, 512, 288, 150); gr.addColorStop(0, "#5fc0ff"); gr.addColorStop(1, "#1f5fb8");
  g.fillStyle = gr; g.beginPath(); g.arc(512, 288, 150, 0, 6.283); g.fill();
  g.fillStyle = "#6fcf6a"; for (const [x, y, a, b] of [[470, 240, 50, 34], [560, 320, 40, 50], [520, 190, 30, 14]]) { g.beginPath(); g.ellipse(x, y, a, b, 0.4, 0, 6.283); g.fill(); }
  g.strokeStyle = "#ffd24a"; g.lineWidth = 6; g.setLineDash([18, 14]); g.beginPath(); g.ellipse(512, 288, 330, 200, -0.15, 0, 6.283); g.stroke(); g.setLineDash([]);
  g.strokeStyle = "#2a3c66"; g.lineWidth = 22; g.strokeRect(0, 0, 1024, 576);
});
const hazardTex = () => ctex("hazard", 512, 64, (g) => {
  g.fillStyle = "#f2c43a"; g.fillRect(0, 0, 512, 64);
  g.fillStyle = "#26222a"; for (let x = -64; x < 576; x += 64) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 32, 64); g.lineTo(x + 64, 0); g.lineTo(x + 32, 0); g.fill(); }
});
const starsTexImpl = () => ctex("stars", 2048, 1024, (g, r) => {
  g.clearRect(0, 0, 2048, 1024);
  for (let i = 0; i < 1400; i++) {
    const x = r() * 2048, y = r() * 1024, s = r() < 0.08 ? 2.6 : r() < 0.3 ? 1.6 : 1.0;
    g.fillStyle = r() < 0.15 ? "#ffe8c8" : r() < 0.3 ? "#cfe0ff" : "#ffffff"; g.globalAlpha = 0.5 + 0.5 * r();
    g.beginPath(); g.arc(x, y, s, 0, 6.283); g.fill();
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 18; i++) { // a few twinkle crosses
    const x = r() * 2048, y = r() * 1024, l = 7 + r() * 6;
    g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - l, y); g.lineTo(x + l, y); g.moveTo(x, y - l); g.lineTo(x, y + l); g.stroke();
  }
});
export const starsTex = starsTexImpl;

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

// ---------------- launch pad (x + 1000) ----------------
/** tower + launch mount + fence + far buildings; the catch arms and the vehicles move, so they live in world.ts */
// ---------------- shared scenery ----------------
const waveTex = () => ctex("seaWaves", 512, 512, (g, r) => {
  g.fillStyle = "#2f86c8"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) { const x = r() * 512, y = r() * 512, w = 20 + r() * 50; g.strokeStyle = r() > 0.5 ? "rgba(255,255,255,0.28)" : "rgba(20,60,120,0.25)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 6, x + w, y); g.stroke(); }
});
const riverTex = () => ctex("riverWaves", 512, 512, (g, r) => {
  g.fillStyle = "#3b8fae"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) { const x = r() * 512, y = r() * 512, w = 24 + r() * 60; g.strokeStyle = r() > 0.5 ? "rgba(255,255,255,0.22)" : "rgba(20,70,100,0.22)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 5, x + w, y); g.stroke(); }
});
const asphaltTex = () => ctex("asphalt", 512, 512, (g, r) => {
  g.fillStyle = "#6b6b74"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 500; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.07)"; g.fillRect(r() * 512, r() * 512, 5, 5); }
});
/** the giant assembly building: pale grey with tall darker panel strips (no flag, no logo) */
const vabTex = () => ctex("vabWall", 1024, 1024, (g, r) => {
  g.fillStyle = "#d9d6cf"; g.fillRect(0, 0, 1024, 1024);
  for (let x = 0; x < 1024; x += 64) { g.fillStyle = (x / 64) % 2 ? "rgba(90,96,110,0.18)" : "rgba(255,255,255,0.08)"; g.fillRect(x, 0, 32, 1024); }
  g.fillStyle = "rgba(60,64,80,0.35)"; for (let y = 0; y < 1024; y += 128) g.fillRect(0, y, 1024, 5);
  for (let i = 0; i < 30; i++) { g.fillStyle = "rgba(0,0,0,0.04)"; g.fillRect(r() * 1024, r() * 1024, 80, 40); }
});
const hangarTex = () => ctex("hangarWall", 512, 512, (g) => {
  g.fillStyle = "#17171c"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "rgba(255,255,255,0.05)"; for (let x = 0; x < 512; x += 32) g.fillRect(x, 0, 4, 512);
});
const scrubM = () => lam("scrub", () => ({ map: rep(ctex("scrubTex", 1024, 1024, (g, r) => {
  g.fillStyle = "#b9b07a"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) { g.fillStyle = r() > 0.4 ? "rgba(100,140,70,0.55)" : "rgba(220,205,150,0.45)"; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 10 + r() * 40, 6 + r() * 18, 0, 0, 6.283); g.fill(); }
}), 30, 30) }));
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
const bushes = (b: Batch, x0: number, x1: number, z: number, dz: number, step: number) => {
  const bush = [lam("bushA", () => ({ color: "#6d9a46" })), lam("bushB", () => ({ color: "#5a8a3e" }))];
  for (let x = x0, i = 0; x < x1; x += step, i++) b.add(new THREE.SphereGeometry(1.1 + 0.5 * Math.sin(i * 3.1), 12, 8), bush[i % 2], At(x, 0.3, z - dz * Math.abs(Math.sin(i * 1.7))));
};
/** the assembly building: a huge pale box with a lower wing (cartoon scale: 110 m tall) */
const vab = (b: Batch, x: number, z: number) => {
  const w = lam("vab", () => ({ map: vabTex() })), dk = lam("vabDoor", () => ({ color: "#8c8a86" }));
  b.add(B(x - 55, 0, z - 50, x + 55, 110, z + 50, 0), w);
  b.add(B(x - 80, 0, z - 30, x - 55, 50, z + 30, 0), w);
  for (const dx of [-30, 0, 30]) b.add(B(x + dx - 7, 0, z + 50, x + dx + 7, 95, z + 50.4), dk);
};

// ---------------- open sea (x -800) ----------------
export const buildOcean = (root: THREE.Object3D) => {
  const b = new Batch();
  const sea = lam("ocean", () => ({ map: rep(waveTex(), 60, 60) }));
  b.add(floorQ(OCEAN - 600, OCEAN + 195, -1600, 600, 0, 1), sea, undefined, false);
  b.build(root);
};

// ---------------- the port: turn basin, quay, far bank (x 0) ----------------
export const buildPort = (root: THREE.Object3D) => {
  const b = new Batch();
  const river = lam("river", () => ({ map: rep(riverTex(), 30, 30) }));
  const conc = lam("quayConc", () => ({ map: rep(concreteTex(), 6, 6) }));
  b.add(floorQ(PORT - 195, PORT + 195, -170, QUAY_Z, 0, 1), river, undefined, false);
  b.add(floorQ(PORT - 195, PORT + 195, QUAY_Z, 120, 1.2, 1), conc, undefined, false);
  // quay face (dark wet concrete) + yellow edge + bollards
  b.add(B(PORT - 195, -1, QUAY_Z - 0.4, PORT + 195, 1.2, QUAY_Z), lam("quayFace", () => ({ color: "#7a766e" })));
  b.add(B(PORT - 195, 1.2, QUAY_Z, PORT + 195, 1.28, QUAY_Z + 0.35), lam("quayEdge", () => ({ color: "#e6c13a" })));
  const bol = lam("bollard", () => ({ color: "#3a3c46" }));
  for (let x = PORT - 190; x < PORT + 190; x += 16) b.add(cyl(0.28, 0.32, 0.7, 12), bol, At(x, 1.2, QUAY_Z + 0.9));
  // far bank: sand edge + scrub + palms
  b.add(floorQ(PORT - 195, PORT + 195, -900, -170, 0.6, 1), scrubM(), undefined, false);
  b.add(B(PORT - 195, -1, -172, PORT + 195, 0.6, -170), lam("bankSand", () => ({ color: "#d8c48e" })));
  for (let x = PORT - 190, i = 0; x < PORT + 190; x += 11, i++) palm(b, x + 3 * Math.sin(i), -178 - 6 * Math.abs(Math.sin(i * 1.3)), 1.4 + 0.3 * Math.sin(i * 2.1), 0.2, i);
  bushes(b, PORT - 190, PORT + 190, -176, 8, 5);
  vab(b, PORT + 90, -330);
  // our side: a few crates and a crane-ish lamp row behind the quay
  const crate = [lam("crateA", () => ({ color: "#c0533a" })), lam("crateB", () => ({ color: "#3a64b8" })), lam("crateC", () => ({ color: "#e0a83a" }))];
  for (let i = 0; i < 9; i++) { const x = PORT - 170 + i * 13; b.add(B(x, 1.2, 30, x + 12, 1.2 + 2.6 * (1 + (i % 2)), 32.5), crate[i % 3]); }
  b.build(root);
};

// ---------------- the road, the hangar (x 400) ----------------
export const buildLand = (root: THREE.Object3D) => {
  const b = new Batch();
  b.add(floorQ(LAND - 195, LAND + 260, -700, 300, 0, 1), scrubM(), undefined, false);
  const road = lam("road", () => ({ map: rep(asphaltTex(), 8, 8) }));
  b.add(floorQ(LAND - 195, HANG_X + 2, ROAD_Z - 9, ROAD_Z + 9, 0.03, 1), road, undefined, false);
  // dashed edge lines (white) both sides
  const line = lam("roadLine", () => ({ color: "#ecebe4" }));
  for (const sz of [-1, 1]) b.add(floorQ(LAND - 195, HANG_X, ROAD_Z + sz * 8.3 - 0.2, ROAD_Z + sz * 8.3 + 0.2, 0.05, 1), line, undefined, false);
  // the black hangar: front face at HANG_X with a tall door opening (z -11..11, y 0..17), lit strip over it
  const hw = lam("hangar", () => ({ map: rep(hangarTex(), 6, 2) }));
  const X0 = HANG_X, X1 = HANG_X + 90, Z = 36, H = 58;
  b.add(B(X0, 0, -Z, X1, H, -11), hw); b.add(B(X0, 0, 11, X1, H, Z), hw); b.add(B(X0, 17, -11, X1, H, 11), hw);
  b.add(B(X0 - 0.5, H, -Z - 0.5, X1 + 0.5, H + 1.2, Z + 0.5), lam("hangarRoof", () => ({ color: "#1c1c22" })));
  b.add(B(X0 + 6, 0, -11, X0 + 6.4, 17, 11), glow("hangarInside", "#1a1820", 1), undefined, false); // the dark inside
  b.add(floorQ(X0, X0 + 6, -11, 11, 0.04, 1), lam("hangarFloor", () => ({ color: "#4a4a52" })), undefined, false);
  b.add(B(X0 - 0.3, 16.4, -11, X0 + 0.2, 16.9, 11), glow("doorLight", "#ffe2a8", 2.2), undefined, false);
  // door leaves slid open to both sides (dark grey panels on the facade)
  const leaf = lam("doorLeaf", () => ({ color: "#3a3a42" }));
  b.add(B(X0 - 0.8, 0, -24, X0 - 0.2, 17.5, -11.5), leaf); b.add(B(X0 - 0.8, 0, 11.5, X0 - 0.2, 17.5, 24), leaf);
  // the assembly building far behind on the left, palms + bushes along the road
  vab(b, LAND + 60, -320);
  for (let x = LAND - 180, i = 0; x < HANG_X - 20; x += 14, i++) { palm(b, x, ROAD_Z - 18 - 4 * (i % 2), 1.3 + 0.25 * Math.sin(i), 0.2, i); palm(b, x + 7, ROAD_Z - 34 - 3 * (i % 2), 1.25 + 0.2 * Math.cos(i), 0.15, i + 2); }
  bushes(b, LAND - 180, HANG_X - 10, ROAD_Z - 13, 5, 6);
  b.build(root);
};

// ---------------- the pad seen from the beach at sunset (x 1000) ----------------
export const PAD_AXIS = [PAD, 0, -70] as const;
export const MOUNT_Y = 18;
const TOWER_X = PAD + 15, TOWER_H = 96, ARM_Y = 70;
export const buildBeach = (root: THREE.Object3D) => {
  const b = new Batch();
  const ground = lam("padGround", () => ({ map: rep(sandTex(), 30, 30) }));
  const conc = lam("padConc", () => ({ map: rep(concreteTex(), 8, 8) }));
  const steel = lam("towerSteel", () => ({ color: "#6c707c" })), dark = lam("towerDark", () => ({ color: "#3a3c46" }));
  const white = lam("tankWhite", () => ({ color: "#efece4" }));
  const [ax, , az] = PAD_AXIS;
  b.add(floorQ(PAD - 195, PAD + 195, -400, 200, 0, 1), ground, undefined, false);
  // sea inlet between the beach and the pad (reads as "across the water")
  b.add(floorQ(PAD - 195, PAD + 195, 200, 300, -0.3, 1), lam("inlet", () => ({ map: rep(waveTex(), 40, 40) })), undefined, false);
  b.add(floorQ(PAD - 195, PAD + 195, 300, 420, 0, 1), lam("beachSand", () => ({ map: rep(ctex("beachSandTex", 512, 512, (g, r) => {
    g.fillStyle = "#e6d3a0"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 300; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.12)" : "rgba(150,120,80,0.12)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 4 + r() * 10, 2 + r() * 5, 0, 0, 6.283); g.fill(); }
  }), 6, 6) })), undefined, false);
  b.add(floorQ(ax - 40, ax + 40, az - 40, az + 40, 0.03, 1), conc, undefined, false);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; b.add(B(ax + 7 * Math.cos(a) - 1, 0, az + 7 * Math.sin(a) - 1, ax + 7 * Math.cos(a) + 1, MOUNT_Y - 2, az + 7 * Math.sin(a) + 1), steel); }
  const ring = new THREE.CylinderGeometry(8.2, 8.2, 2.2, 40, 1, true); ring.translate(0, MOUNT_Y - 1.1, 0); b.add(ring, dark, At(ax, 0, az));
  const tx = TOWER_X, tz = az, hw = 4;
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.add(B(tx + dx * hw - 0.6, 0, tz + dz * hw - 0.6, tx + dx * hw + 0.6, TOWER_H, tz + dz * hw + 0.6), steel);
  for (let y = 6; y < TOWER_H; y += 6) {
    b.add(B(tx - hw, y, tz - hw - 0.3, tx + hw, y + 0.6, tz - hw + 0.3), steel); b.add(B(tx - hw, y, tz + hw - 0.3, tx + hw, y + 0.6, tz + hw + 0.3), steel);
    b.add(B(tx - hw - 0.3, y, tz - hw, tx - hw + 0.3, y + 0.6, tz + hw), steel); b.add(B(tx + hw - 0.3, y, tz - hw, tx + hw + 0.3, y + 0.6, tz + hw), steel);
  }
  b.add(B(tx - hw - 1.6, ARM_Y - 4, tz - hw - 1, tx - hw + 0.4, ARM_Y + 2.5, tz + hw + 1), dark);
  for (const sz of [-1, 1]) b.add(B(tx - hw - 16, ARM_Y - 3, tz + sz * 6.5 - 1.2, tx - hw - 1, ARM_Y, tz + sz * 6.5 + 1.2), dark); // the arms, parked open
  b.add(B(tx - hw - 0.8, TOWER_H, tz - hw - 0.8, tx + hw + 0.8, TOWER_H + 3, tz + hw + 0.8), dark);
  b.add(cyl(0.35, 0.2, 18, 8), steel, At(tx, TOWER_H + 3, tz));
  for (let i = 0; i < 6; i++) b.add(cyl(3.2, 3.2, 26, 20), white, At(PAD + 60 + i * 8, 0, -150 - (i % 2) * 8));
  for (let i = 0; i < 6; i++) b.add(new THREE.SphereGeometry(3.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), white, At(PAD + 60 + i * 8, 26, -150 - (i % 2) * 8));
  for (let x = PAD - 180, i = 0; x < PAD + 190; x += 17, i++) palm(b, x, 190 - 5 * (i % 2), 1.4, 0.2, i);
  bushes(b, PAD - 190, PAD + 190, 186, 6, 7);
  b.build(root);
};
