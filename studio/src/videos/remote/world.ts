// One three.js scene with both places of the outage short (phone store, back office), the moving parts (wall screen,
// display phones, card reader, register, office monitor, rack LEDs), the light rig; update(id, f, camera) poses everything
// for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { buildLiving, buildSky, glow } from "./build";
import { chanTex, clockFaceTex, rackTex } from "./screens";
import { ctex, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, camAt, ShotDef, TV, CLOCK, HUB, ROUTER, SPEAKER, HOUSE, tvAt, clockAt, serverAt, speakerOn, routerOn, Chan } from "./story";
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
  private tv: THREE.Mesh; private chans = new Map<Chan, THREE.Material>();
  private minute = new THREE.Group(); private hour = new THREE.Group();
  private ring: THREE.Mesh; private rLeds: THREE.Mesh[] = []; private hubLed: THREE.Mesh;
  private racks: THREE.Mesh[] = []; private rackOn: THREE.Material[] = []; private rackOff: THREE.Material;
  private plug = new THREE.Group(); private beacon = new THREE.Group(); private beam: THREE.Mesh;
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
    buildLiving(R); buildSky(R);
    // ---- the TV picture (material swapped per frame) ----
    for (const k of ["hills", "fish", "cook", "status"] as const) this.chans.set(k, glow("tv_" + k, "#ffffff", 1.08, chanTex(k)));
    this.chans.set("wait", this.chans.get("hills")!);
    this.tv = new THREE.Mesh(new THREE.PlaneGeometry(TV.w, TV.h), this.chans.get("hills")!); this.tv.position.set(TV.x, TV.y, TV.z - 0.005); this.tv.rotation.y = Math.PI; R.add(this.tv);
    // ---- wall clock: face + two hands (groups rotate about the face normal) ----
    const face = new THREE.Mesh(new THREE.CircleGeometry(CLOCK.r, 48), lam("clockFaceM", () => ({ map: clockFaceTex() })));
    face.position.set(CLOCK.x, CLOCK.y, CLOCK.z - 0.02); face.rotation.y = Math.PI; R.add(face);
    const ink = lam("handInk", () => ({ color: "#241726" }));
    for (const [g, len, w] of [[this.minute, CLOCK.r * 0.82, 0.022], [this.hour, CLOCK.r * 0.55, 0.03]] as const) {
      g.position.set(CLOCK.x, CLOCK.y, CLOCK.z - 0.035 - (g === this.minute ? 0.006 : 0)); R.add(g);
      const hm = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.006), g === this.minute ? lam("handRed", () => ({ color: "#e8483c" })) : ink); hm.position.y = len / 2 - 0.02; g.add(hm);
    }
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), ink); pin.position.set(CLOCK.x, CLOCK.y, CLOCK.z - 0.045); R.add(pin);
    // ---- smart speaker light ring, router + hub LEDs ----
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.011, 8, 32), glow("spkRing", "#5ad8ff", 2.6)); this.ring.rotation.x = Math.PI / 2; this.ring.position.set(SPEAKER[0], SPEAKER[1] + 0.183, SPEAKER[2]); R.add(this.ring);
    for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), glow("routerLed", "#5aff7a", 2.4)); l.position.set(ROUTER[0] - 0.08 + i * 0.05, ROUTER[1] + 0.035, ROUTER[2] + 0.092); R.add(l); this.rLeds.push(l); }
    this.hubLed = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.008, 0.004), glow("hubLed", "#5ab8ff", 2.4)); this.hubLed.position.set(HUB[0], HUB[1] + 0.018, HUB[2] + 0.052); R.add(this.hubLed);
    // ---- the server house: rack windows (lit / dark), the plug at the socket, the orange beacon on the roof ----
    this.rackOn = [glow("rackG0", "#ffffff", 1.25, rackTex("g0")), glow("rackG1", "#ffffff", 1.25, rackTex("g1"))]; this.rackOff = lam("rackOff", () => ({ map: rackTex("off") }));
    const x0 = HOUSE.x - HOUSE.w / 2, y0 = HOUSE.y - 1.2, z1 = HOUSE.z + HOUSE.d / 2;
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 1.38), this.rackOn[i % 2]); m.position.set(x0 + 0.45 + i * 0.78 + 0.3, y0 + 1.3, z1 + 0.035); R.add(m); this.racks.push(m); }
    const x1 = HOUSE.x + HOUSE.w / 2;
    this.plug.position.set(x1 - 0.15, y0 + 0.62, z1 + 0.05); this.plug.scale.setScalar(1.7); R.add(this.plug);
    const pb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.3), lam("plugM", () => ({ color: "#f4f1ea" }))); pb.position.z = 0.15; this.plug.add(pb);
    for (const sx of [-0.05, 0.05]) { const pr = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.06, 0.12), lam("steel", () => ({ color: "#9aa3b8" }))); pr.position.set(sx, 0, -0.04); this.plug.add(pr); }
    const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 10), lam("pLead", () => ({ color: "#f4f1ea" }))); lead.rotation.x = Math.PI / 2; lead.position.z = 0.5; this.plug.add(lead);
    this.beacon.position.set(HOUSE.x + 1.2, y0 + HOUSE.h + 0.18, HOUSE.z + 0.6); R.add(this.beacon);
    const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.12, 16), lam("monBlack", () => ({ color: "#22252e" }))); bb.position.y = 0.06; this.beacon.add(bb);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), glow("beaconOn", "#ff9a2a", 2.4)); dome.position.y = 0.12; this.beacon.add(dome);
    this.beam = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.1, 16, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.45, 0.08), transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    this.beam.rotation.z = Math.PI / 2; this.beam.position.set(0.6, 0.2, 0); this.beam.layers.set(NOINK); this.beacon.add(this.beam);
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
    const big = s.place === "sky" ? 22 : 7;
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
    const tvk = tvAt(id, t); this.tv.material = this.chans.get(tvk)!;
    const ma = clockAt(id, t); this.minute.rotation.z = -ma; this.hour.rotation.z = -(0.9 + ma / 12);
    this.ring.visible = speakerOn(id, t);
    const ron = routerOn(id, t); for (const l of this.rLeds) l.visible = ron && (Math.floor(t * 7 + l.position.x * 40) % 4 !== 0);
    this.hubLed.visible = id !== 3 || Math.floor(t * 3) % 2 === 0;
    const sv = serverAt(id, t);
    this.racks.forEach((m, i) => { m.material = sv.lights >= (i + 1) / 3 - 0.01 ? this.rackOn[(i + Math.floor(t * 3)) % 2] : this.rackOff; });
    this.plug.position.z = HOUSE.z + HOUSE.d / 2 + 0.05 + sv.plug; this.plug.position.y = HOUSE.y - 1.2 + 0.62 - 1.2 * sv.plug * sv.plug; this.plug.position.x = HOUSE.x + HOUSE.w / 2 - 0.15 + 0.5 * sv.plug;
    this.plug.rotation.x = 1.5 * sv.plug; this.plug.rotation.y = 0;
    this.beacon.visible = sv.beacon; this.beam.visible = sv.beacon; this.beacon.rotation.y = sv.beacon ? t * 7 : 0;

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
