// One three.js scene with both places of the outage short (phone store, back office), the moving parts (wall screen,
// display phones, card reader, register, office monitor, rack LEDs), the light rig; update(id, f, camera) poses everything
// for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { buildStore, buildOffice, buildRoom, glow, PHONE_SPOTS, READER_FACE } from "./build";
import { heroFoldTex, foldOnTex, readerTex, registerTex, benchTex, gaugeTex, gaugeTicks, starTex, rigScreenTex, rigBackTex } from "./screens";
import { ctex, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, camAt, ShotDef, SCREEN, T1, T2, REGISTER, COUNTER, MONITOR, STREAMCAM, GAUGE, RIG, HW, PH, PY, rigAt, gaugeAt } from "./story";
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
  private screen: THREE.Mesh;
  private tally: THREE.Mesh; private pivot = new THREE.Group(); private fill: THREE.Mesh; private star: THREE.Mesh; private led: THREE.Mesh;
  private ledOn: THREE.Material; private ledOff: THREE.Material;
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
    buildStore(R); buildOffice(R); buildRoom(R);
    // ---- the store wall screen: a giant open foldable ----
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), glow("wHeroFold", "#ffffff", 1.05, heroFoldTex())); this.screen.position.set(SCREEN.x, SCREEN.y, SCREEN.z); R.add(this.screen);
    // ---- display foldables' faces ----
    const pOn = glow("foldOn", "#ffffff", 1.1, foldOnTex());
    const pg = new THREE.PlaneGeometry(0.184, 0.166);
    for (const t of [T1, T2]) for (const [px, py, pz] of PHONE_SPOTS(t)) {
      const m = new THREE.Mesh(pg, pOn); m.position.set(px, py + 0.1, pz); m.rotation.set(-0.45, 0, 0); m.translateZ(0.0075); R.add(m);
    }
    // ---- card reader + register (idle) ----
    const rd = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.13), glow("rd_ok", "#ffffff", 1.1, readerTex("ok"))); rd.position.set(...READER_FACE()); rd.rotation.x = -Math.PI / 2; R.add(rd);
    const reg = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.28), glow("regOn", "#ffffff", 1.05, registerTex(true))); reg.position.set(REGISTER[0], COUNTER.y + 0.42, REGISTER[2]); reg.rotation.set(0, -0.35, 0); reg.rotateX(-0.2); reg.translateZ(0.017); R.add(reg);
    // ---- repair bench monitor ----
    const mon = new THREE.Mesh(new THREE.PlaneGeometry(MONITOR.w, MONITOR.h), glow("benchMon", "#ffffff", 1.1, benchTex())); mon.position.set(MONITOR.x, MONITOR.y, MONITOR.z); mon.rotation.y = -0.35; mon.translateZ(0.001); R.add(mon);
    // ---- the red tally lamp on the stream camera ----
    this.tally = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), glow("tally", "#ff3030", 3.0)); this.tally.position.set(STREAMCAM[0] + 0.05, STREAMCAM[1] + 0.285, STREAMCAM[2]); R.add(this.tally);
    // ---- the fold-count monitor: panel, green fill bar (scaled per frame), segment ticks, the star that lights at one million ----
    const G = GAUGE;
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(G.w, G.h), glow("gaugeBg", "#ffffff", 1.0, gaugeTex())); bg.position.set(G.x, G.y, G.z); R.add(bg);
    const bx0 = G.x - G.w / 2 + G.w * (158 / 768), bw = G.w * (464 / 768), bh = G.h * (84 / 432), by = G.y + G.h / 2 - G.h * (216 / 432);
    const fg = new THREE.PlaneGeometry(1, bh); fg.translate(0.5, 0, 0);
    this.fill = new THREE.Mesh(fg, glow("gaugeFill", "#3fe07a", 1.6)); this.fill.position.set(bx0, by, G.z + 0.002); this.fill.userData.bw = bw; R.add(this.fill);
    const tk = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshBasicMaterial({ map: gaugeTicks(), transparent: true, depthWrite: false }));
    tk.position.set(bx0 + bw / 2, by, G.z + 0.004); tk.layers.set(NOINK); R.add(tk);
    this.star = new THREE.Mesh(new THREE.PlaneGeometry(G.h * 0.36, G.h * 0.36), new THREE.MeshBasicMaterial({ map: starTex(), transparent: true, depthWrite: false, color: new THREE.Color(2.2, 2.0, 1.6) }));
    this.star.position.set(G.x - G.w / 2 + G.w * (694 / 768), by, G.z + 0.006); this.star.layers.set(NOINK); R.add(this.star);
    // ---- the folding rig: fixed left half + the right half on a pivot about the vertical hinge axis ----
    const body = lam("rigBody", () => ({ color: "#3a3f4c" })), steel = lam("steel", () => ({ color: "#9aa3b8" })), dark = lam("monBlack", () => ({ color: "#22252e" }));
    const scrMat = glow("rigScr", "#ffffff", 1.12, rigScreenTex());
    const half = (u0: number, u1: number) => { const g = new THREE.PlaneGeometry(HW - 0.014, PH - 0.022); const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setX(i, u0 + (u1 - u0) * uv.getX(i)); return g; };
    const L = new THREE.Mesh(new THREE.BoxGeometry(HW, PH, 0.014), body); L.position.set(RIG.x - HW / 2, PY + PH / 2, RIG.z - 0.007); L.castShadow = true; R.add(L);
    const Ls = new THREE.Mesh(half(0, 0.5), scrMat); Ls.position.set(RIG.x - HW / 2 + 0.002, PY + PH / 2, RIG.z + 0.0007); R.add(Ls);
    this.pivot.position.set(RIG.x, 0, RIG.z + 0.001); R.add(this.pivot);
    const Rb = new THREE.Mesh(new THREE.BoxGeometry(HW, PH, 0.014), body); Rb.position.set(HW / 2, PY + PH / 2, -0.008); Rb.castShadow = true; this.pivot.add(Rb);
    const Rs = new THREE.Mesh(half(0.5, 1), scrMat); Rs.position.set(HW / 2 - 0.002, PY + PH / 2, -0.0003); this.pivot.add(Rs);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(HW - 0.01, PH - 0.01), lam("rigBack", () => ({ map: rigBackTex() }))); back.position.set(HW / 2, PY + PH / 2, -0.0156); back.rotation.y = Math.PI; this.pivot.add(back);
    const bump = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.075, 0.008), dark); bump.position.set(HW - 0.04, PY + PH - 0.055, -0.02); this.pivot.add(bump);
    for (const [dx, dy] of [[-0.012, 0.018], [0.012, 0.018], [0, -0.016]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.006, 14), lam("lens", () => ({ color: "#3a3f4c" }))); l.rotation.x = Math.PI / 2; l.position.set(HW - 0.04 + dx, PY + PH - 0.055 + dy, -0.025); this.pivot.add(l); }
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, PH + 0.06, 12), steel); axle.position.set(0, PY + PH / 2 - 0.02, -0.008); this.pivot.add(axle);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(HW * 0.62, 0.04, 0.018), steel); arm.position.set(HW * 0.31, PY + PH * 0.42, -0.033); this.pivot.add(arm);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 20), lam("pad", () => ({ color: "#e8483c" }))); pad.rotation.x = Math.PI / 2; pad.position.set(HW * 0.62, PY + PH * 0.42, -0.026); this.pivot.add(pad);
    // status lamp on the base
    this.ledOn = glow("ledGreen", "#3fe07a", 3.0); this.ledOff = glow("ledRed", "#ff3030", 3.0);
    this.led = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 8), this.ledOn); this.led.position.set(RIG.x + 0.22, RIG.y + 0.11, RIG.z + 0.095); R.add(this.led);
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
    const big = s.place === "store" ? 12 : 7;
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
    this.tally.visible = Math.floor(t * 2) % 2 === 0;
    const rg = rigAt(id, t), gv = gaugeAt(id, t);
    this.pivot.rotation.y = -(1 - THREE.MathUtils.clamp(rg.open, 0, 1)) * Math.PI * 0.985;
    this.led.material = rg.run ? this.ledOn : this.ledOff; this.led.visible = rg.run || Math.floor(t * 6) % 2 === 0;
    this.fill.scale.x = Math.max(0.001, gv) * this.fill.userData.bw;
    this.star.visible = gv >= 0.999;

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
