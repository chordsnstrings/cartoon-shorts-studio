// One three.js scene with both places of the arcade short (server room with racks + six arcade cabinets, the cloud island
// with its server house), the moving parts (game screens, rack LEDs, the forced rack door, alarm beacons), the light rig;
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { buildArcade, buildSky, glow } from "./build";
import { rackTex, tetrisTex, pongTex, frogTex, invTex, breakTex, dungeonTex, prizeTex, alarmTex, marqueeTex } from "./screens";
import { ctex, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, camAt, ShotDef, HOUSE, CABS, CAB, ROOM, RACKS_X, RACK_Z, OPEN_RACK, screenAt, rackDoorAt, alarmAt, Scr } from "./story";
import { lam } from "./build";

const glowTex = () => ctex("glowDisc", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.28, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});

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
  private screens: THREE.Mesh[] = []; private scrMats = new Map<string, THREE.Material>();
  private rackFronts: THREE.Mesh[] = []; private rackOn: THREE.Material[] = [];
  private door = new THREE.Group();
  private beacons: { dome: THREE.Mesh; beam: THREE.Group }[] = []; private domeOff: THREE.Material; private domeOn: THREE.Material;
  private houseRacks: THREE.Mesh[] = [];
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
    buildArcade(R); buildSky(R);
    // ---- arcade screens (material swapped per frame) + lit marquees ----
    const C = CAB;
    for (const [i, c] of CABS.entries()) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(C.scrW, C.scrH), this.scrMat({ game: c.game, k: 0, rot: 0, l: 30, r: 0 }));
      m.position.set(ROOM + c.x, C.scrY, c.z + C.scrZ - 0.005); m.rotation.x = -C.tilt; R.add(m); this.screens.push(m);
      const mq = new THREE.Mesh(new THREE.PlaneGeometry(C.w - 0.14, 0.15), glow("marq" + i, "#ffffff", 1.25, marqueeTex(i, c.col)));
      mq.position.set(ROOM + c.x, C.h - 0.105, c.z + 0.205); R.add(mq);
      // alarm beacon on the cabinet top: dome + two additive beams spinning
      const g = new THREE.Group(); g.position.set(ROOM + c.x, C.h, c.z - 0.05); R.add(g);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.06, 16), lam("monBlack", () => ({ color: "#22252e" }))); base.position.y = 0.03; g.add(base);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), lam("domeOff", () => ({ color: "#8a2a2a" }))); dome.position.y = 0.06; g.add(dome);
      const beam = new THREE.Group(); beam.position.y = 0.32; g.add(beam);
      for (const sgn of [-1, 1]) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.4, 20, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.12, 0.08), transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }));
        cone.rotation.z = sgn * Math.PI / 2; cone.position.x = sgn * 1.2; cone.layers.set(NOINK); beam.add(cone);
      }
      this.beacons.push({ dome, beam });
    }
    this.domeOff = lam("domeOff", () => ({ color: "#8a2a2a" })); this.domeOn = glow("domeOn", "#ff3a2a", 2.8);
    // ---- rack fronts (LED panels), the forced rack's door on a hinge ----
    this.rackOn = [glow("rackG0", "#ffffff", 1.2, rackTex("g0")), glow("rackG1", "#ffffff", 1.2, rackTex("g1"))];
    RACKS_X.forEach((rx, i) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.85), this.rackOn[i % 2]); m.position.set(ROOM + rx, 1.0, RACK_Z + 0.004); R.add(m); this.rackFronts.push(m);
    });
    const ox = ROOM + RACKS_X[OPEN_RACK];
    this.door.position.set(ox + 0.29, 0.05, RACK_Z + 0.03); R.add(this.door);
    const grille = ctex("grille", 256, 512, (g2) => {
      g2.fillStyle = "#3a404e"; g2.fillRect(0, 0, 256, 512);
      g2.fillStyle = "#1a1d24"; for (let y = 16; y < 500; y += 14) for (let x = 16; x < 240; x += 14) { g2.beginPath(); g2.arc(x, y, 4, 0, 6.283); g2.fill(); }
      g2.strokeStyle = "#5a6272"; g2.lineWidth = 10; g2.strokeRect(5, 5, 246, 502);
    });
    const dp = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.95, 0.03), lam("doorGrille", () => ({ map: grille }))); dp.position.set(-0.29, 0.975, 0); this.door.add(dp);
    const hd = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.22, 0.04), lam("steel", () => ({ color: "#9aa3b8" }))); hd.position.set(-0.52, 1.0, 0.03); this.door.add(hd);
    // other racks: closed grille doors too, so the opened one stands out (fronts behind them only show through the holes)
    // ---- the server house on the cloud: lit rack windows ----
    const x0 = HOUSE.x - HOUSE.w / 2, y0 = HOUSE.y - 1.2, z1 = HOUSE.z + HOUSE.d / 2;
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 1.38), this.rackOn[i % 2]); m.position.set(x0 + 0.45 + i * 0.78 + 0.3, y0 + 1.3, z1 + 0.035); R.add(m); this.houseRacks.push(m); }
  }

  private scrMat(s: Scr) {
    const key = JSON.stringify(s);
    let m = this.scrMats.get(key);
    if (!m) {
      const tex = s.game === "tetris" ? tetrisTex(s.rot ?? 0) : s.game === "pong" ? pongTex(s.l ?? 0, s.r ?? 0, s.k) : s.game === "frog" ? frogTex(s.k) : s.game === "inv" ? invTex(s.k)
        : s.game === "break" ? breakTex(s.k) : s.game === "dungeon" ? dungeonTex(s.k % 8) : s.game === "prize" ? prizeTex(s.k) : alarmTex(s.k);
      m = glow("scr|" + key, "#ffffff", 1.12, tex); this.scrMats.set(key, m);
    }
    return m;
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
    const big = s.place === "sky" ? 22 : 9;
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
    for (const o of this.root.children) if (o.userData.cloud !== undefined) {
      const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial;
      const want = cloudHD(o.userData.cloud, LOOK.day.cloud);
      if (m.map !== want) { m.map = want; m.needsUpdate = true; }
    }
    untone(L.fog, this.fog.color);
    this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;

    // ---- moving parts ----
    CABS.forEach((c, i) => { this.screens[i].material = this.scrMat(screenAt(id, c.game, t)); });
    this.rackFronts.forEach((m, i) => { m.material = this.rackOn[(i + Math.floor(t * 3)) % 2]; });
    this.houseRacks.forEach((m, i) => { m.material = this.rackOn[(i + Math.floor(t * 3)) % 2]; });
    this.door.rotation.y = rackDoorAt(id, t);
    const al = alarmAt(id, t);
    this.beacons.forEach((bc, i) => { bc.dome.material = al ? this.domeOn : this.domeOff; bc.beam.visible = al; bc.beam.rotation.y = t * 6 + i * 1.3; });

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
