// One three.js scene: the kitchen of the boil short + its moving parts (the cooktop's live LED face panel, glowing zone rings,
// the pasta pot with bubbles + foam that trembles, the soup pot that boils over); update(id, f, camera) poses everything for
// shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { buildKitchen, lam, cyl, glow } from "./build";
import { ctex } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, camAt, ShotDef, PANEL, ZP, ZS, POT, stoveAt, Stove, Face } from "./story";

const glowTex = () => ctex("glowDisc", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.28, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});

// ---------------- the LED face panel (live canvas) ----------------
const PW = 640, PHt = Math.round((640 * (PANEL.y1 - PANEL.y0)) / PANEL.w);
const panelCv = document.createElement("canvas"); panelCv.width = PW; panelCv.height = PHt;
export const panelTex = new THREE.CanvasTexture(panelCv); panelTex.colorSpace = THREE.SRGBColorSpace; panelTex.anisotropy = 8;
let panelKey = "";
const drawPanel = (s: Stove, t: number) => {
  const sense = Math.round(s.sense * 10) / 10, ph = sense > 0 ? Math.floor(t * 12) % 6 : 0, bars = Math.round(s.heat * 9);
  const key = `${s.face}|${bars}|${sense}|${ph}`;
  if (key === panelKey) return; panelKey = key;
  const g = panelCv.getContext("2d")!, H = PHt;
  g.fillStyle = "#151827"; g.fillRect(0, 0, PW, H);
  const C = "#7ff6ff"; g.strokeStyle = C; g.fillStyle = C; g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = 17;
  const ey = H * 0.36, ex = [PW * 0.3, PW * 0.7];
  const A = (x: number, y: number, r: number, a0: number, a1: number) => { g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); };
  const f: Face = s.face;
  for (const [i, x] of ex.entries()) {
    if (f === "happy" || f === "proud" || (f === "wink" && i === 0)) A(x, ey + 22, 36, Math.PI * 1.1, Math.PI * 1.9);
    else if (f === "wink") { g.beginPath(); g.ellipse(x, ey, 22, 30, 0, 0, 6.283); g.fill(); }
    else if (f === "shock" || f === "alert") { A(x, ey, 40, 0, 6.283); g.beginPath(); g.arc(x, ey, 13, 0, 6.283); g.fill(); }
    else if (f === "closed" || f === "feel") A(x, ey - 16, 34, Math.PI * 0.15, Math.PI * 0.85);
    else if (f === "blink") A(x, ey - 16, 34, Math.PI * 0.15, Math.PI * 0.85);
    else if (f === "dots") { g.beginPath(); g.arc(x, ey, 13, 0, 6.283); g.fill(); }
    else { g.fillStyle = "#ff8fb0"; g.beginPath(); const y = ey + 34; g.moveTo(x, y); g.bezierCurveTo(x - 66, y - 50, x - 36, y - 92, x, y - 58); g.bezierCurveTo(x + 36, y - 92, x + 66, y - 50, x, y); g.fill(); g.fillStyle = C; }
  }
  if (f === "alert") for (const s2 of [-1, 1]) { g.beginPath(); g.moveTo(PW / 2 + s2 * 168, ey - 72); g.lineTo(PW / 2 + s2 * 104, ey - 72); g.stroke(); } // raised flat brows
  if (f === "dots") { g.beginPath(); g.moveTo(PW * 0.3 - 34, ey - 38); g.lineTo(PW * 0.3 + 30, ey - 56); g.moveTo(PW * 0.7 + 34, ey - 38); g.lineTo(PW * 0.7 - 30, ey - 56); g.stroke(); }
  g.lineWidth = 15; g.beginPath();
  const my = H * 0.6;
  if (f === "happy" || f === "love" || f === "wink" || f === "feel" || f === "blink") g.arc(PW / 2, my - 30, 44, 0.15 * Math.PI, 0.85 * Math.PI);
  else if (f === "proud") { g.arc(PW / 2, my - 40, 58, 0.1 * Math.PI, 0.9 * Math.PI); g.closePath(); g.fillStyle = "#ff8fb0"; g.fill(); g.fillStyle = C; }
  else if (f === "shock" || f === "alert") g.ellipse(PW / 2, my, 20, 26, 0, 0, 6.283);
  else if (f === "dots") { g.moveTo(PW / 2 - 40, my); for (let k = 1; k <= 4; k++) g.lineTo(PW / 2 - 40 + k * 20, my + (k % 2 ? -10 : 10)); }
  else { g.moveTo(PW / 2 - 30, my); g.lineTo(PW / 2 + 30, my); }
  g.stroke();
  // heat level: nine bars along the bottom, warm when on
  const bw = 34, gap = 12, x0 = (PW - 9 * bw - 8 * gap) / 2, by = H * 0.8;
  for (let i = 0; i < 9; i++) { g.fillStyle = i < bars ? (i < 3 ? "#ffd84a" : i < 6 ? "#ff9a3c" : "#ff5a3c") : "#2c3146"; const hh = 18 + i * 5; g.fillRect(x0 + i * (bw + gap), by + 44 - hh, bw, hh); }
  // sensing: a wiggly vibration wave across the panel's top band
  if (sense > 0) { g.strokeStyle = "#ffd84a"; g.lineWidth = 9; g.beginPath(); for (let x = 30; x <= PW - 30; x += 8) { const y = H * 0.1 + 22 * sense * Math.sin(x * 0.06 + ph) * (x > PW * 0.35 && x < PW * 0.65 ? 1.6 : 0.6); x === 30 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
  panelTex.needsUpdate = true;
};

// ---------------- the pots ----------------
type PotParts = { puddle?: THREE.Mesh; g: THREE.Group; cap: THREE.Mesh; foam: THREE.Group; drips: THREE.Mesh[]; bubbles: THREE.Mesh[]; surf: THREE.Mesh; extra: THREE.Object3D[] };
const makePot = (body: string, liquid: string, foamCol: string, pasta: boolean): PotParts => {
  const g = new THREE.Group(), { r, h } = POT;
  const mBody = lam("pot" + body, () => ({ color: body, side: THREE.DoubleSide })), mIn = lam("potIn" + body, () => ({ color: "#d8dde6", side: THREE.DoubleSide }));
  const side = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.97, h, 40, 1, true).translate(0, h / 2, 0), mBody);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r * 0.92, h, 40, 1, true).translate(0, h / 2, 0), mIn); inner.material.side = THREE.BackSide;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.97, 0.012, 8, 40).rotateX(Math.PI / 2).translate(0, h, 0), mBody);
  const bot = new THREE.Mesh(new THREE.CircleGeometry(r * 0.97, 32).rotateX(-Math.PI / 2).translate(0, 0.004, 0), lam("potBot", () => ({ color: "#3a3f56" })));
  g.add(side, inner, rim, bot);
  for (const s of [-1, 1]) { const hd = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 8, 16, Math.PI).translate(0, 0, 0), lam("potH", () => ({ color: "#2a2e3e" }))); hd.rotation.set(0, s > 0 ? 0 : Math.PI, -Math.PI / 2); hd.position.set(s * (r + 0.005), h * 0.78, 0); g.add(hd); }
  const surf = new THREE.Mesh(new THREE.CircleGeometry(r * 0.93, 32).rotateX(-Math.PI / 2), lam("liq" + liquid, () => ({ color: liquid }))); surf.position.y = h - 0.05; g.add(surf);
  const bubbles: THREE.Mesh[] = [], mB = lam("bub" + liquid, () => ({ color: new THREE.Color(liquid).lerp(new THREE.Color("#ffffff"), 0.6) }));
  for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mB); bubbles.push(m); g.add(m); }
  const foam = new THREE.Group(), mF = lam("foam" + foamCol, () => ({ color: foamCol })), mF2 = lam("foam2" + foamCol, () => ({ color: new THREE.Color(foamCol).multiplyScalar(0.93) }));
  for (let i = 0; i < 37; i++) { const a = i * 2.39996, rr = i === 0 ? 0 : r * (0.25 + 0.68 * Math.sqrt(i / 36)); const m = new THREE.Mesh(new THREE.SphereGeometry(0.045 + 0.02 * ((i * 7) % 3) / 2, 14, 10), i % 3 ? mF : mF2); m.position.set(rr * Math.cos(a), 0, rr * Math.sin(a)); m.userData.base = m.position.clone(); foam.add(m); }
  g.add(foam);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.97, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), mF); g.add(cap);
  const drips: THREE.Mesh[] = [];
  for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.4; const m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), mF); m.userData.a = a; drips.push(m); g.add(m); }
  const extra: THREE.Object3D[] = [];
  if (pasta) for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(cyl(0.006, 0.006, 0.3, 5), lam("spag", () => ({ color: "#f2cf6a" }))); const a = i * 0.7; m.position.set(r * 0.5 * Math.cos(a) - 0.02, h - 0.12, r * 0.5 * Math.sin(a) - 0.04); m.rotation.set(-0.55 + 0.06 * Math.sin(i * 3), 0.3 * Math.cos(i), 0.5 + 0.1 * Math.sin(i * 2)); g.add(m); extra.push(m); }
  else { const ld = new THREE.Mesh(cyl(0.012, 0.012, 0.36, 8), lam("ladle", () => ({ color: "#c9ced8" }))); ld.position.set(0.05, h - 0.1, -0.06); ld.rotation.set(-0.35, 0, -0.55); g.add(ld); }
  if (!pasta) for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.01, 14), lam("carrot", () => ({ color: "#ff8a2a" }))); extra.push(m); g.add(m); }
  g.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = true; o.receiveShadow = true; } });
  let puddle: THREE.Mesh | undefined;
  if (!pasta) { puddle = new THREE.Mesh(new THREE.CircleGeometry(0.1, 24).rotateX(-Math.PI / 2).scale(1.6, 1, 0.8), mF); puddle.position.set(0.02, 0.003, r + 0.06); g.add(puddle); }
  return { g, cap, foam, drips, bubbles, surf, extra, puddle };
};
/** pose a pot: foam level k (0 flat .. 1 over the rim), bubbling b, tremble amplitude sh, film time t */
const posePot = (P: PotParts, k: number, b: number, sh: number, t: number, pasta: boolean, dome = 1) => {
  const { r, h } = POT;
  const top = h - 0.05 + 0.03 * Math.max(0, k);
  P.surf.position.y = top;
  P.bubbles.forEach((m, i) => { const ph = (t * (1.2 + b * 2.2) + i * 0.37) % 1, a = i * 2.4 + Math.floor(t * 1.3 + i * 0.37) * 1.3, rr = r * 0.75 * Math.sqrt(((i * 0.618) % 1)); const s = b * 0.035 * Math.sin(ph * Math.PI) * (0.6 + 0.5 * ((i * 3) % 4) / 3);
    m.visible = s > 0.004 && k < 0.6; m.scale.setScalar(Math.max(0.001, s)); m.position.set(rr * Math.cos(a), top, rr * Math.sin(a)); });
  const fk = Math.max(0, (k - 0.15) / 0.85);
  P.foam.visible = fk > 0.02;
  P.foam.children.forEach((m, i) => { const bs = m.userData.base as THREE.Vector3, d = Math.hypot(bs.x, bs.z) / r, wob = 0.008 * Math.sin(t * 13 + i * 1.7);
    m.visible = pasta && (d < 0.62 || fk > 0.55 + 0.3 * (d - 0.62));
    m.position.set(bs.x * (0.85 + 0.25 * fk), top + dome * fk * (0.16 * (1 - 0.55 * d * d)) - 0.03 + wob, bs.z * (0.85 + 0.25 * fk)); m.scale.setScalar(Math.max(0.05, 0.3 + 0.75 * fk) * (1 + 0.08 * Math.sin(t * 9 + i))); });
  P.cap.visible = fk > 0.05; P.cap.position.y = top; P.cap.scale.set(0.92, Math.max(0.02, dome * fk * 1.05), 0.92);
  const over = Math.max(0, (k - 0.82) / 0.3) * (pasta ? 1 : 1.8);
  P.drips.forEach((m, i) => { const a = m.userData.a as number, len = over * (pasta ? 0.03 + 0.03 * ((i * 5) % 3) : 0.03 + 0.025 * ((i * 5) % 3)); m.visible = over > 0.02; m.position.set((r + 0.02) * Math.sin(a), h + 0.01 - len * 0.6, (r + 0.02) * Math.cos(a)); m.scale.set(pasta ? 1.3 : 1.7, 0.9 + len * 12, pasta ? 1.1 : 1.3); });
  if (P.puddle) { P.puddle.visible = over > 0.3; P.puddle.scale.setScalar(Math.min(1, over)); }
  if (!pasta) P.extra.forEach((m, i) => { const a = i * 1.05 + t * 0.4, rr = r * (0.3 + 0.12 * (i % 3)); m.position.set(rr * Math.cos(a), top + 0.006 + fk * 0.12, rr * Math.sin(a)); m.visible = true; });
  P.g.rotation.set(sh * 0.035 * Math.sin(t * 61), 0, sh * 0.035 * Math.sin(t * 53 + 1));
  return sh * 0.006 * Math.sin(t * 71);
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private sunDisc: THREE.Mesh;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunCache = new Map<number, THREE.Vector3>();
  private pasta = makePot("#e2453c", "#cfe6f2", "#fffdf6", true); private soup = makePot("#2f9a8a", "#f08a3c", "#f59a4a", false);
  private ringP: THREE.Mesh; private ringS: THREE.Mesh;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el)); gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -2; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    this.sunDisc = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, depthWrite: false, fog: false, color: new THREE.Color(3, 2.9, 2.6) }));
    this.sunDisc.renderOrder = -0.5; this.sunDisc.frustumCulled = false; this.sunDisc.layers.set(NOINK);
    R.add(this.sky, this.sunDisc);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.sun, this.sun.target);
    buildKitchen(R);
    // the live face panel (backguard screen) + glowing zone rings + the two pots
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(PANEL.w, PANEL.y1 - PANEL.y0), new THREE.MeshBasicMaterial({ map: panelTex, color: new THREE.Color(1.15, 1.15, 1.15) }));
    pic.position.set(PANEL.x, (PANEL.y0 + PANEL.y1) / 2, PANEL.z + 0.034); R.add(pic);
    const ring = (z: number[]) => { const m = new THREE.Mesh(new THREE.RingGeometry(POT.r + 0.012, POT.r + 0.05, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ff5a2a" })); m.position.set(z[0], z[1] + 0.002, z[2]); R.add(m); return m; };
    this.ringP = ring(ZP); this.ringS = ring(ZS);
    this.pasta.g.position.set(ZP[0], ZP[1], ZP[2]); this.soup.g.position.set(ZS[0], ZS[1], ZS[2]); R.add(this.pasta.g, this.soup.g);
    void glow;
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.02; cam.far = 2000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = new THREE.Vector3(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const big = 9;
    const Rr = THREE.MathUtils.clamp(dist * 1.3 + 2.5, 3, big);
    this.sun.position.copy(focus).addScaledVector(sunDir, 120); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 1; sc.far = 260; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * Math.max(1, Rr / 6);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    const showSun = false;
    this.sunDisc.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 950);
      this.sunDisc.quaternion.copy(cam.quaternion); this.sunDisc.scale.set(120, 120, 1);
      (this.sunDisc.material as THREE.MeshBasicMaterial).color.setRGB(3.0, 2.2, 1.4);
    }
    untone(L.fog, this.fog.color);
    this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;

    // ---- moving parts ----
    const st = stoveAt(id, t);
    drawPanel(st, t);
    const heat = (m: THREE.Mesh, k: number) => { const c = (m.material as THREE.MeshBasicMaterial).color; c.setRGB(0.12 + 2.2 * k, 0.06 + 0.75 * k * k, 0.08 + 0.12 * k); };
    heat(this.ringP, st.heat * (0.92 + 0.08 * Math.sin(t * 7))); heat(this.ringS, st.soup >= 0 ? st.soupHeat : 0);
    const dx = posePot(this.pasta, st.foam, st.bub, st.shake, t, true); this.pasta.g.position.set(ZP[0] + dx, ZP[1], ZP[2] + dx * 0.6);
    this.soup.g.visible = st.soup >= 0; if (st.soup >= 0) posePot(this.soup, st.soup, 1, 0.25, t + 3, false, 0.28);

    // ---- cast + effects ----
    const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    const stg = stage(id, t, { pos: cam.position, right, sun: sunDir });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of stg.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 2.5 * sc2 + 0.3))) continue;
      const ac = this.actor(ai++);
      const [w, hh, kq] = p.size ?? [300, 500, 0.5];
      ac.r = this.pool.req(p.key, w, hh, kq, p.draw);
      ac.mesh.visible = true;
      ac.mesh.position.set(p.x, p.y, p.z);
      ac.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      ac.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      ac.mesh.castShadow = L.actorShadow;
      used.push(ac);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of stg.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const ef = this.fx(fi++);
      ef.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      ef.use(!!p.soft);
      ef.mesh.visible = true;
      ef.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) ef.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { ef.mesh.quaternion.copy(cam.quaternion); ef.mesh.rotateZ(p.rot ?? 0); }
      ef.mesh.scale.set(p.w, p.h, 1);
      fused.push(ef);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const ac of used) ac.bind();
    for (const ef of fused) ef.bind();
    return focus;
  }
}
