// The wheel-legged delivery robot ("a dog on roller skates"): a blue cargo box on four jointed legs, each leg ending in a wheel.
// Generic design (no logo): rounded blue box with a darker bumper band, a lid seam, a dark face panel at the front with two cyan
// pill eyes (happy arcs / wide circles), a little antenna with a yellow tip, a brown parcel strapped on top.
// Built from primitives (two-tone lit, inked by the world ink pass). Nose toward +z at yaw 0. Each frame the four wheel centres
// are placed on the real ground (story.groundAt) with a look-ahead so a wheel lifts over a step before it reaches it; the body
// height + pitch + roll follow the four feet and the legs are solved per frame (two-bone IK in the leg's sagittal plane).
import * as THREE from "three";
import { lam, glow, cyl } from "./build";
import { NOINK } from "./ink";
import { RivrState, groundAt, clamp01, smooth as smooth01 } from "./story";

const L1 = 0.27, L2 = 0.27, WR = 0.085, H0 = 0.47, HX = 0.3, HZ = 0.28, HY = -0.11;
type Leg = { hip: THREE.Group; knee: THREE.Group; wheel: THREE.Group; front: boolean; sx: number };

export class Rivr {
  g = new THREE.Group();
  private body = new THREE.Group();
  private legs: Leg[] = [];
  private eyes: THREE.Mesh[] = [];
  private arcs: THREE.Mesh[] = [];
  private wide: THREE.Mesh[] = [];
  private antenna = new THREE.Group();
  private parcel = new THREE.Group();
  private eyeOn: THREE.Material; private eyeOff: THREE.Material;

  constructor(parent: THREE.Object3D) {
    const blue = lam("rvBlue", () => ({ color: "#3d7be0" })), navy = lam("rvNavy", () => ({ color: "#24448c" }));
    const dark = lam("rvDark", () => ({ color: "#2e3240" })), joint = lam("rvJoint", () => ({ color: "#4a8af0" }));
    const tire = lam("rvTire", () => ({ color: "#1b1c22" })), hub = lam("rvHub", () => ({ color: "#c9ced8" }));
    const face = lam("rvFace", () => ({ color: "#151a26" }));
    this.eyeOn = glow("rvEyeOn", "#8ff4ff", 3.0); this.eyeOff = lam("rvEyeOff", () => ({ color: "#46506a" }));
    this.g.add(this.body);
    const rb = (w: number, h: number, d: number, r: number) => { const gg = new THREE.CapsuleGeometry(r, d - 2 * r, 6, 16); gg.rotateX(Math.PI / 2); gg.scale(w / (2 * r), h / (2 * r), 1); return gg; };
    const rbox = (w: number, h: number, d: number, r: number) => { const s = new THREE.Shape(); const x0 = -w / 2 + r, x1 = w / 2 - r, y0 = -h / 2 + r, y1 = h / 2 - r;
      s.moveTo(x0, -h / 2); s.lineTo(x1, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, y0); s.lineTo(w / 2, y1); s.quadraticCurveTo(w / 2, h / 2, x1, h / 2);
      s.lineTo(x0, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, y1); s.lineTo(-w / 2, y0); s.quadraticCurveTo(-w / 2, -h / 2, x0, -h / 2);
      const gg = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r * 0.5, bevelEnabled: true, bevelThickness: r * 0.5, bevelSize: r * 0.5, bevelSegments: 3, curveSegments: 6 });
      gg.translate(0, 0, -(d - 2 * r * 0.5) / 2); return gg; };
    // body box (cargo compartment) + bumper band + lid seam
    const box = new THREE.Mesh(rbox(0.46, 0.32, 0.74, 0.07), blue); box.position.y = 0.02; this.body.add(box);
    const band = new THREE.Mesh(rbox(0.49, 0.07, 0.78, 0.03), navy); band.position.y = -0.11; this.body.add(band);
    const lid = new THREE.Mesh(rbox(0.47, 0.025, 0.75, 0.01), navy); lid.position.y = 0.13; this.body.add(lid);
    // face panel on the front with two eyes
    const fp = new THREE.Mesh(rbox(0.34, 0.15, 0.03, 0.05), face); fp.position.set(0, 0.03, 0.385); this.body.add(fp);
    for (const sx of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.03, 4, 12), this.eyeOn); e.position.set(sx * 0.07, 0.035, 0.403); e.layers.set(NOINK); this.body.add(e); this.eyes.push(e);
      const a = new THREE.Mesh(new THREE.RingGeometry(0.018, 0.03, 16, 1, 0, Math.PI), this.eyeOn); a.position.set(sx * 0.07, 0.025, 0.403); a.layers.set(NOINK); this.body.add(a); this.arcs.push(a);
      const w = new THREE.Mesh(new THREE.RingGeometry(0.014, 0.032, 18), this.eyeOn); w.position.set(sx * 0.07, 0.035, 0.403); w.layers.set(NOINK); this.body.add(w); this.wide.push(w);
    }
    // sensor bar above the face + antenna at the back
    const bar = new THREE.Mesh(rb(0.2, 0.04, 0.05, 0.02), dark); bar.position.set(0, 0.125, 0.37); this.body.add(bar);
    this.antenna.position.set(-0.15, 0.17, -0.3); this.body.add(this.antenna);
    const rod = new THREE.Mesh(cyl(0.009, 0.009, 0.2, 6), dark); this.antenna.add(rod);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), glow("rvTip", "#ffd84a", 1.5)); tip.position.y = 0.21; this.antenna.add(tip);
    // the parcel strapped on top
    const pb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.42), lam("rvBox", () => ({ color: "#c9965e" }))); pb.position.y = 0.11;
    const pt = new THREE.Mesh(new THREE.BoxGeometry(0.365, 0.225, 0.07), lam("rvTape", () => ({ color: "#e8d6b0" }))); pt.position.y = 0.11;
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.235, 0.03), navy); strap.position.set(0, 0.11, 0.12);
    this.parcel.add(pb, pt, strap); this.parcel.position.y = 0.17; this.body.add(this.parcel);
    // legs: hip joint -> upper leg -> knee joint -> lower leg -> wheel (axis along x, outside the leg)
    const upper = new THREE.Mesh(cyl(0.032, 0.04, L1, 10), dark); upper.rotation.x = Math.PI;
    const lower = new THREE.Mesh(cyl(0.026, 0.032, L2, 10), dark); lower.rotation.x = Math.PI;
    for (const front of [true, false]) for (const sx of [-1, 1]) {
      const hip = new THREE.Group(), knee = new THREE.Group(), wheel = new THREE.Group();
      const hj = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), joint); hip.add(hj);
      hip.add(upper.clone());
      const kj = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), joint); kj.position.y = -L1; hip.add(kj);
      knee.position.y = -L1; hip.add(knee);
      knee.add(lower.clone());
      wheel.position.set(sx * 0.045, -L2, 0); knee.add(wheel);
      const tg = new THREE.CylinderGeometry(WR, WR, 0.05, 22); tg.rotateZ(Math.PI / 2);
      wheel.add(new THREE.Mesh(tg, tire));
      const hg = new THREE.CylinderGeometry(WR * 0.55, WR * 0.55, 0.054, 16); hg.rotateZ(Math.PI / 2);
      wheel.add(new THREE.Mesh(hg, hub));
      for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.012, WR * 1.5), dark); sp.rotation.x = (k * Math.PI) / 3; wheel.add(sp); }
      this.g.add(hip);
      this.legs.push({ hip, knee, wheel, front, sx });
    }
    this.g.traverse((o) => { if (o instanceof THREE.Mesh && !o.layers.isEnabled(NOINK)) o.castShadow = true; });
    this.g.visible = false;
    parent.add(this.g);
  }

  pose(s: RivrState | null, t: number) {
    if (!s) { this.g.visible = false; return; }
    this.g.visible = true;
    const S = s.scale, cy = Math.cos(s.yaw), sy = Math.sin(s.yaw);
    const [x, z] = s.p;
    // ---- wheel centres on the ground (world), with step look-ahead along the motion ----
    const dir = s.mv >= 0 ? 1 : -1;
    const fwd = [sy * dir, cy * dir];
    const wy: number[] = [];
    for (const L of this.legs) {
      const lx = L.sx * (HX + 0.045), lz = L.front ? HZ : -HZ;
      const fx = x + (lx * cy + lz * sy) * S, fz = z + (-lx * sy + lz * cy) * S;
      const g0 = groundAt(fx, fz);
      let lift = 0, clear = 0;
      for (let o = -0.4; o <= 0.22; o += 0.02) {
        if (o > 0 && !s.step) break;
        const gg = groundAt(fx + fwd[0] * o, fz + fwd[1] * o) - g0;
        if (gg <= 0) continue;
        const w = o >= 0 ? clamp01((0.22 - o) / 0.15) : smooth01((0.4 + o) / 0.4);
        if (gg * w > lift) { lift = gg * w; clear = w; }
      }
      wy.push(g0 + lift + 0.05 * S * 4 * clear * (1 - clear) + WR * S);
    }
    const mean = (wy[0] + wy[1] + wy[2] + wy[3]) / 4;
    const front = (wy[0] + wy[1]) / 2, rear = (wy[2] + wy[3]) / 2, left = (wy[0] + wy[2]) / 2, right = (wy[1] + wy[3]) / 2;
    const jolt = s.jolt ?? 0;
    const shake = jolt * 0.04 * Math.sin(t * 60);
    const pitch = Math.atan2((rear - front) / S, 2 * HZ) - jolt * 0.28; // + = nose down
    const roll = Math.atan2((right - left) / S, 2 * (HX + 0.045)) * -1 + shake;
    this.g.position.set(x, mean - WR * S, z); this.g.rotation.set(0, s.yaw, 0); this.g.scale.setScalar(S);
    const bob = s.mv ? 0.006 * Math.sin(t * 17) : 0.004 * Math.sin(t * 2.4);
    const hy = H0 + bob + jolt * 0.04;
    this.body.position.set(0, hy, 0); this.body.rotation.set(pitch, 0, roll, "XZY");
    this.antenna.rotation.set(-0.1 * s.mv, 0, (s.wag ?? 0) * 0.5 * Math.sin(t * 15) + 0.06 * Math.sin(t * 3.1) + jolt * 0.6 * Math.sin(t * 40));
    this.parcel.visible = s.parcel !== false;
    // eyes (look shifts them sideways a little)
    const e = s.eye, lk = (s.look ?? 0) * 0.025;
    this.eyes.forEach((m, i) => { m.visible = e === 1 || e === 0; m.material = e > 0 ? this.eyeOn : this.eyeOff; m.position.x = (i ? 1 : -1) * 0.07 + lk; });
    this.arcs.forEach((m, i) => { m.visible = e === 2; m.position.x = (i ? 1 : -1) * 0.07 + lk; });
    this.wide.forEach((m, i) => { m.visible = e === 3; m.position.x = (i ? 1 : -1) * 0.07 + lk; });
    // ---- legs: hip in the pitched/rolled body, wheel centre target in the robot frame ----
    this.body.updateMatrix();
    const hipV = new THREE.Vector3();
    for (let i = 0; i < 4; i++) {
      const L = this.legs[i];
      hipV.set(L.sx * HX, HY, L.front ? HZ : -HZ).applyMatrix4(this.body.matrix);
      L.hip.position.copy(hipV);
      const ty = (wy[i] - (mean - WR * S)) / S, tz = L.front ? HZ : -HZ;
      const dz = tz - hipV.z, dy = ty - hipV.y, d = Math.min(L1 + L2 - 0.001, Math.max(0.08, Math.hypot(dz, dy)));
      const base = Math.atan2(dz, -dy), A = Math.acos(clamp01((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
      const a1 = L.front ? base + A : base - A; // front knees point forward, rear knees backward (the robot's stance)
      const kneeZ = Math.sin(a1) * L1, kneeY = -Math.cos(a1) * L1;
      const a2 = Math.atan2(dz - kneeZ, -(dy - kneeY));
      L.hip.rotation.set(-a1, 0, 0); L.knee.rotation.set(-(a2 - a1), 0, 0);
      L.wheel.rotation.set(s.spin + a2, 0, 0);
    }
  }
}
