// The tether drone: a generic winged delivery aircraft (no logo) built from primitives, two-tone lit and inked by the
// world ink pass. White fuselage with nose LED "eyes", a long straight wing with teal tips, two booms with four lift
// rotors, a pusher prop, a V-tail. Its delivery POD hangs below on a tether: a white teardrop with a teal band, little
// fins and two dot eyes. Nose toward +z at yaw 0; ~2.4 m span at scale 1.
import * as THREE from "three";
import { lam, glow, cyl } from "./build";
import { NOINK } from "./ink";
import { V3 } from "./story";

export type ZipState = { p: V3; yaw: number; pitch: number; roll: number; scale: number; eye: number; fly: boolean;
  /** pod top in world space (null = docked in the belly) */ pod: V3 | null; podScale?: number; podSpin?: number; podEye?: number };

const capsule = (r: number, len: number) => { const g = new THREE.CapsuleGeometry(r, len, 8, 20); g.rotateX(Math.PI / 2); return g; };
const BELLY: V3 = [0, -0.2, 0.05];

export class Zip {
  g = new THREE.Group();
  private tilt = new THREE.Group();
  private discs: THREE.Mesh[] = [];
  private blades: THREE.Mesh[] = [];
  private pusher: THREE.Mesh; private pusherBlade: THREE.Mesh;
  private leds: THREE.Mesh[] = [];
  private ledOn: THREE.Material; private ledOff: THREE.Material;
  private dock: THREE.Group;
  pod = new THREE.Group();
  private tether: THREE.Mesh;
  private v = new THREE.Vector3();
  constructor(parent: THREE.Object3D) {
    const white = lam("zpWhite", () => ({ color: "#f6f4ee" })), grey = lam("zpGrey", () => ({ color: "#c9ced8" }));
    const teal = lam("zpTeal", () => ({ color: "#1fb3a6" })), dark = lam("zpDark", () => ({ color: "#2f3646" })), black = lam("zpBlack", () => ({ color: "#1b1e26" }));
    const T = this.tilt; this.g.add(T);
    const body = new THREE.Mesh(capsule(0.17, 0.9), white); body.scale.set(1.0, 0.95, 1); T.add(body);
    const band = new THREE.Mesh(capsule(0.174, 0.12), teal); band.position.z = -0.05; band.scale.set(1.0, 0.95, 1); T.add(band);
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), dark); canopy.scale.set(1, 0.5, 1.6); canopy.position.set(0, 0.12, 0.3); T.add(canopy);
    // wing (slight dihedral) with teal tips
    for (const sx of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.04, 0.32), white); w.position.set(sx * 0.62, 0.1, 0.08); w.rotation.z = sx * 0.05; T.add(w);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.33), teal); tip.position.set(sx * 1.17, 0.13, 0.08); tip.rotation.z = sx * 0.05; T.add(tip);
      // boom with two lift rotors
      const boom = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.3), grey); boom.position.set(sx * 0.55, 0.04, 0.0); T.add(boom);
      for (const sz of [-0.58, 0.58]) {
        const hub = new THREE.Mesh(cyl(0.035, 0.035, 0.08, 12), dark); hub.position.set(sx * 0.55, 0.06, sz); T.add(hub);
        const bl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.008, 0.05), black); bl.position.set(sx * 0.55, 0.15, sz); T.add(bl); this.blades.push(bl);
        const disc = new THREE.Mesh(new THREE.CircleGeometry(0.26, 28), new THREE.MeshBasicMaterial({ color: "#c9d2de", transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }));
        disc.rotation.x = -Math.PI / 2; disc.position.set(sx * 0.55, 0.15, sz); disc.layers.set(NOINK); T.add(disc); this.discs.push(disc);
      }
    }
    // V-tail + pusher prop at the back
    for (const sx of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.3, 0.2), white); f.position.set(sx * 0.12, 0.2, -0.55); f.rotation.z = -sx * 0.6; T.add(f); }
    this.pusher = new THREE.Mesh(new THREE.CircleGeometry(0.2, 24), new THREE.MeshBasicMaterial({ color: "#c9d2de", transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }));
    this.pusher.position.set(0, 0, -0.68); this.pusher.layers.set(NOINK); T.add(this.pusher);
    this.pusherBlade = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.01), black); this.pusherBlade.position.set(0, 0, -0.68); T.add(this.pusherBlade);
    // nose LED eyes
    this.ledOn = glow("zpLedOn", "#bff4ff", 3.0); this.ledOff = lam("zpLedOff", () => ({ color: "#5a6070" }));
    for (const sx of [-1, 1]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 8), this.ledOn); l.position.set(sx * 0.075, 0.04, 0.6); T.add(l); this.leds.push(l); }
    // docked pod nose peeking from the belly
    this.dock = new THREE.Group();
    const dn = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 10), white); dn.scale.set(1, 0.7, 1.3); dn.position.set(...BELLY); this.dock.add(dn);
    T.add(this.dock);
    T.traverse((o) => { if (o instanceof THREE.Mesh && !o.layers.isEnabled(NOINK)) o.castShadow = true; });
    // ---- the pod (own group in world space; origin = tether attach point on its top) ----
    const P = this.pod;
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), white); shell.scale.set(1, 1.25, 1); shell.position.y = -0.3; P.add(shell);
    const pb = new THREE.Mesh(cyl(0.225, 0.225, 0.07, 28), teal); pb.position.y = -0.33; pb.scale.set(1.0, 1, 1.0); P.add(pb);
    const cap = new THREE.Mesh(cyl(0.05, 0.03, 0.06, 12), dark); cap.position.y = -0.06; P.add(cap);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.12), teal); fin.position.set(0.2 * Math.sin(a), -0.5, 0.2 * Math.cos(a)); fin.rotation.y = a; P.add(fin); }
    const eyeM = lam("zpPodEye", () => ({ color: "#241726" }));
    for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), eyeM); e.position.set(sx * 0.07, -0.24, 0.205); e.scale.set(1, 1.4, 0.5); P.add(e); }
    P.traverse((o) => { if (o instanceof THREE.Mesh) o.castShadow = true; });
    P.visible = false;
    // ---- tether ----
    this.tether = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), lam("zpTether", () => ({ color: "#3a3d48" })));
    this.tether.visible = false; this.tether.castShadow = true; this.tether.frustumCulled = false;
    this.g.visible = false;
    parent.add(this.g, P, this.tether);
  }
  /** world point of the belly (tether exit) */
  belly(s: ZipState): V3 {
    const o = new THREE.Object3D(); o.position.set(...s.p); o.rotation.set(0, s.yaw, 0); o.scale.setScalar(s.scale);
    const t = new THREE.Object3D(); t.rotation.set(s.pitch, 0, s.roll); o.add(t); o.updateMatrixWorld(true);
    const v = new THREE.Vector3(...BELLY).applyMatrix4(t.matrixWorld);
    return [v.x, v.y, v.z];
  }
  pose(s: ZipState | null, t: number) {
    if (!s) { this.g.visible = false; this.pod.visible = false; this.tether.visible = false; return; }
    this.g.visible = true;
    this.g.position.set(...s.p); this.g.rotation.set(0, s.yaw, 0); this.g.scale.setScalar(s.scale);
    this.tilt.rotation.set(s.pitch, 0, s.roll);
    const a = t * 41;
    this.blades.forEach((b, i) => { b.visible = !s.fly; b.rotation.y = i * 0.7 + 0.3; });
    this.discs.forEach((d) => (d.visible = s.fly));
    this.pusher.visible = s.fly; this.pusherBlade.visible = !s.fly; this.pusherBlade.rotation.z = a;
    for (const l of this.leds) l.material = s.eye > 0 ? this.ledOn : this.ledOff;
    this.dock.visible = !s.pod;
    if (!s.pod) { this.pod.visible = false; this.tether.visible = false; return; }
    const ps = s.podScale ?? s.scale;
    this.pod.visible = true; this.pod.position.set(...s.pod); this.pod.scale.setScalar(ps); this.pod.rotation.set(0, s.podSpin ?? 0, 0);
    const b = this.belly(s), top = this.v.set(...s.pod);
    const d = new THREE.Vector3(b[0] - top.x, b[1] - top.y, b[2] - top.z), L = d.length();
    this.tether.visible = L > 0.05;
    const r = 0.022 * Math.max(1, ps);
    this.tether.position.set((b[0] + top.x) / 2, (b[1] + top.y) / 2, (b[2] + top.z) / 2);
    this.tether.scale.set(r, L, r);
    this.tether.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  }
}
