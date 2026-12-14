// One three.js scene with every place of the barge short (open sea, the port's turn basin, the road + black hangar, the pad
// from the beach), the moving parts (barge with the booster, two tugboats, the many-wheeled transporter with a second booster,
// the booster standing at the pad), the sky (+ sun disc) and the light rig; update(id, f, camera) poses everything for shot
// `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { buildOcean, buildPort, buildLand, buildBeach, lam, glow, cyl, PAD_AXIS, MOUNT_Y } from "./build";
import { ctex, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import {
  FPS, SHOTS, camAt, ShotDef, OCEAN, PORT, LAND, PAD, BR, BOOST_H, BARGE_L, BARGE_W, DECK_Y, SADDLE, CART_H, ROAD_Z, BASIN_Z,
  bargeAt, cartX,
} from "./story";

const glowTex = () => ctex("glowDisc", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.28, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
/** brushed stainless: warm light grey with ring seams and faint vertical streaks */
const steelTex = () => ctex("stainless", 512, 1024, (g, r) => {
  g.fillStyle = "#d4d6da"; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 60; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.10)" : "rgba(60,64,80,0.07)"; g.fillRect(r() * 512, 0, 2 + r() * 10, 1024); }
  g.fillStyle = "rgba(40,36,52,0.45)"; for (let y = 0; y < 1024; y += 128) g.fillRect(0, y, 512, 4);
});
const gridTex = () => ctex("gridFin", 256, 256, (g) => {
  g.fillStyle = "#2c2e36"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#121218"; for (let y = 12; y < 256; y += 30) for (let x = 12; x < 256; x += 30) g.fillRect(x, y, 22, 22);
});
/** the open engine end: a dark dome with 33 empty sockets (3 + 10 + 20), pale rims */
const socketsTex = () => ctex("sockets33", 1024, 1024, (g) => {
  g.fillStyle = "#4a4c56"; g.fillRect(0, 0, 1024, 1024);
  const sock = (x: number, y: number, r: number) => {
    g.fillStyle = "#c9ccd4"; g.beginPath(); g.arc(x, y, r * 1.28, 0, 6.283); g.fill();
    g.fillStyle = "#0d0d12"; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
    g.strokeStyle = "rgba(255,255,255,0.18)"; g.lineWidth = 4; g.beginPath(); g.arc(x - r * 0.15, y - r * 0.15, r * 0.7, 3.6, 5.2); g.stroke();
  };
  for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.283 + 0.5; sock(512 + 70 * Math.cos(a), 512 + 70 * Math.sin(a), 44); }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; sock(512 + 220 * Math.cos(a), 512 + 220 * Math.sin(a), 42); }
  for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283 + 0.16; sock(512 + 400 * Math.cos(a), 512 + 400 * Math.sin(a), 40); }
});
const hullTex = () => ctex("bargeHull", 1024, 256, (g, r) => {
  g.fillStyle = "#3f5a7a"; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = "#b8473a"; g.fillRect(0, 196, 1024, 60); // red waterline band
  g.fillStyle = "#e9e4d6"; g.fillRect(0, 0, 1024, 14); // white rail line
  for (let i = 0; i < 26; i++) { g.fillStyle = "rgba(120,70,50,0.18)"; g.fillRect(r() * 1024, 20 + r() * 150, 6 + r() * 10, 30 + r() * 60); } // rust streaks
});
const deckTex = () => ctex("bargeDeck", 512, 512, (g, r) => {
  g.fillStyle = "#7c7e84"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 300; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"; g.fillRect(r() * 512, r() * 512, 6, 6); }
  g.strokeStyle = "rgba(40,36,52,0.4)"; g.lineWidth = 3; g.strokeRect(0, 0, 512, 512);
});

/** a booster lying or standing: its own group, base (engine end) at local y 0, axis along local +y */
const makeBooster = () => {
  const g = new THREE.Group();
  const ss = lam("boostSteel", () => ({ map: steelTex() })), dk = lam("boostDark", () => ({ color: "#2c2c34" }));
  const body = new THREE.Mesh(cyl(BR, BR, 52, 40), ss);
  const hot = new THREE.Mesh(cyl(BR * 0.98, BR * 0.98, 4, 40).translate(0, 52, 0), dk);
  const cap = new THREE.Mesh(new THREE.CircleGeometry(BR * 0.97, 40).rotateX(-Math.PI / 2).translate(0, 56.02, 0), lam("boostTop", () => ({ color: "#55575f" })));
  const bsk = new THREE.Mesh(cyl(BR * 0.9, BR, 1.4, 32).translate(0, -0.6, 0), dk);
  const end = new THREE.Mesh(new THREE.CircleGeometry(BR * 0.93, 48).rotateX(Math.PI / 2).translate(0, -0.64, 0), lam("sockets", () => ({ map: socketsTex() })));
  g.add(body, hot, cap, bsk, end);
  const gm = lam("gridFin", () => ({ map: gridTex(), side: THREE.DoubleSide }));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4, fin = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.4, 2.8), gm);
    fin.position.set((BR + 1.4) * Math.cos(a), 50, (BR + 1.4) * Math.sin(a)); fin.rotation.y = -a + Math.PI / 2; g.add(fin);
  }
  // chines (two thin strakes down the sides) so a lying booster reads as a rocket, not a pipe
  for (const s of [-1, 1]) { const ch = new THREE.Mesh(new THREE.BoxGeometry(0.5, 44, 0.5).translate(0, 26, 0), dk); ch.position.set(0, 0, s * (BR + 0.15)); g.add(ch); }
  g.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
};
/** cradle saddles under a lying booster (along local x from -L/2..L/2) */
const saddles = (g: THREE.Group, y0: number, xs: number[]) => {
  const m = lam("saddle", () => ({ color: "#e0a83a" })), pad = lam("saddlePad", () => ({ color: "#3a3c46" }));
  for (const x of xs) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(2.2, SADDLE + 1.6, BR * 1.7).translate(0, (SADDLE + 1.6) / 2, 0), m);
    s.position.set(x, y0, 0); g.add(s);
    const p = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.3, BR * 1.75), pad); p.position.set(x, y0 + SADDLE + 1.6 - 0.15, 0); g.add(p);
  }
};
/** a small tugboat: red hull, white wheelhouse, black tyre fenders, a funnel; bow at +x, origin at the waterline */
const makeTug = () => {
  const g = new THREE.Group();
  const hull = lam("tugHull", () => ({ color: "#c8423a" })), white = lam("tugWhite", () => ({ color: "#f1ece0" })), blk = lam("tugBlack", () => ({ color: "#26262c" }));
  const glass = lam("tugGlass", () => ({ color: "#3d5f9a" })), deck = lam("tugDeck", () => ({ color: "#8a6a4a" }));
  const shape = new THREE.Shape(); shape.moveTo(-7, -3.6); shape.lineTo(4, -3.6); shape.quadraticCurveTo(9, -2.2, 9.6, 0); shape.quadraticCurveTo(9, 2.2, 4, 3.6); shape.lineTo(-7, 3.6); shape.quadraticCurveTo(-8.4, 0, -7, -3.6);
  const hg = new THREE.ExtrudeGeometry(shape, { depth: 3.0, bevelEnabled: false }); hg.rotateX(-Math.PI / 2); hg.translate(0, -1.2, 0);
  g.add(new THREE.Mesh(hg, hull));
  const dg = new THREE.ShapeGeometry(shape); dg.rotateX(-Math.PI / 2); dg.translate(0, 1.82, 0); g.add(new THREE.Mesh(dg, deck));
  const fender = new THREE.Mesh(new THREE.TorusGeometry(0.0, 0, 3, 3), blk); void fender;
  for (let i = 0; i < 7; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.28, 8, 14), blk); t.position.set(-6 + i * 2, 1.0, 3.75); g.add(t); const t2 = t.clone(); t2.position.z = -3.75; g.add(t2); }
  const bowF = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.6, 4.2), blk); bowF.position.set(9.4, 1.0, 0); g.add(bowF);
  const box1 = new THREE.Mesh(new THREE.BoxGeometry(6, 2.6, 5).translate(0, 1.3, 0), white); box1.position.set(-0.5, 1.8, 0); g.add(box1);
  const wh = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.4, 4.2).translate(0, 1.2, 0), white); wh.position.set(0.6, 4.4, 0); g.add(wh);
  const win = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.9, 4.3), glass); win.position.set(0.6, 6.0, 0); g.add(win);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.3, 4.8), blk); roof.position.set(0.6, 6.95, 0); g.add(roof);
  const fun = new THREE.Mesh(cyl(0.6, 0.6, 2.6, 14), blk); fun.position.set(-2.8, 4.4, 0); g.add(fun);
  const band = new THREE.Mesh(cyl(0.62, 0.62, 0.5, 14), hull); band.position.set(-2.8, 6.0, 0); g.add(band);
  const mast = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.6, 0.2).translate(0, 1.3, 0), blk); mast.position.set(0.6, 7.1, 0); g.add(mast);
  g.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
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
  private barge = new THREE.Group();
  private tugs: THREE.Group[] = [];
  private cart = new THREE.Group(); private wheels: THREE.Mesh[] = [];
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
    this.sunDisc = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, depthWrite: false, fog: false, color: new THREE.Color(3, 2.2, 1.4) }));
    this.sunDisc.renderOrder = -0.5; this.sunDisc.frustumCulled = false; this.sunDisc.layers.set(NOINK);
    R.add(this.sky, this.sunDisc);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.sun, this.sun.target);
    // clouds per place (far, high)
    for (const [cx, n, y0, z0, pal] of [[OCEAN, 9, 120, -500, 0], [PORT, 7, 120, -520, 0], [LAND, 7, 130, -520, 0], [PAD, 7, 70, -380, 1]] as const) for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudHD(i % 4, pal ? LOOK.golden.cloud : LOOK.day.cloud), color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 90 + (i % 3) * 30;
      m.position.set(cx - 220 + i * 55, y0 + (i % 3) * 28, z0 - (i % 2) * 70); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); R.add(m);
    }
    buildOcean(R); buildPort(R); buildLand(R); buildBeach(R);

    // ---- the barge: hull box with a raked bow, deck, low rails, a small deckhouse at the stern, booster on four saddles ----
    const hullM = lam("hull", () => ({ map: hullTex() })), deckM = lam("deck", () => ({ map: deckTex() }));
    const L = BARGE_L, Wd = BARGE_W, hz = Wd / 2, bottom = -2.2;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(L, DECK_Y - bottom, Wd).translate(0, (DECK_Y + bottom) / 2, 0), hullM);
    const bow = new THREE.Mesh(new THREE.CylinderGeometry(hz, hz, DECK_Y - bottom, 24, 1, false, 0, Math.PI).translate(0, (DECK_Y + bottom) / 2, 0), hullM);
    bow.position.x = L / 2; bow.scale.set(0.55, 1, 1);
    const deck = new THREE.Mesh(new THREE.PlaneGeometry(L, Wd).rotateX(-Math.PI / 2).translate(0, DECK_Y + 0.01, 0), deckM);
    this.barge.add(hull, bow, deck);
    const railM = lam("rail", () => ({ color: "#e9e4d6" }));
    for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(L, 0.9, 0.25).translate(0, DECK_Y + 0.45, 0), railM); r.position.z = s * (hz - 0.2); this.barge.add(r); }
    const house = new THREE.Mesh(new THREE.BoxGeometry(5, 3.2, 7).translate(0, DECK_Y + 1.6, 0), lam("deckhouse", () => ({ color: "#efe9da" })));
    house.position.set(-L / 2 + 4, 0, -(hz - 5)); this.barge.add(house);
    const hwin = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.8, 7.1), lam("dhGlass", () => ({ color: "#3d5f9a" }))); hwin.position.set(-L / 2 + 4, DECK_Y + 2.3, -(hz - 5)); this.barge.add(hwin);
    saddles(this.barge, DECK_Y, [-20, -6, 8, 22]);
    const bb = makeBooster(); bb.rotation.z = -Math.PI / 2; bb.position.set(-BOOST_H / 2 + 1, DECK_Y + SADDLE + BR, 0); this.barge.add(bb); // engine end at -x (stern), nose at +x
    this.barge.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = true; o.receiveShadow = true; } });
    R.add(this.barge);
    for (let i = 0; i < 2; i++) { const t = makeTug(); R.add(t); this.tugs.push(t); }

    // ---- the transporter: long yellow deck on rows of black wheels, booster on saddles ----
    const cy = lam("cartYel", () => ({ color: "#e8a83a" })), cdk = lam("cartDark", () => ({ color: "#3a3c46" }));
    const CL = 50, CW = 8;
    const plat = new THREE.Mesh(new THREE.BoxGeometry(CL, 0.9, CW).translate(0, CART_H - 0.45, 0), cy); this.cart.add(plat);
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(CL - 0.4, 0.5, CW - 0.6).translate(0, CART_H - 1.1, 0), cdk); this.cart.add(skirt);
    const wg = new THREE.CylinderGeometry(0.5, 0.5, 0.45, 16).rotateX(Math.PI / 2);
    const hubM = lam("hub", () => ({ color: "#b8bac2" })), tyre = lam("tyre", () => ({ color: "#1c1c22" }));
    for (let i = 0; i < 22; i++) for (const s of [-1, -0.45, 0.45, 1]) {
      const w = new THREE.Mesh(wg, tyre); w.position.set(-CL / 2 + 1.4 + i * ((CL - 2.8) / 21), 0.5, s * (CW / 2 - 0.35)); this.cart.add(w); this.wheels.push(w);
      if (Math.abs(s) === 1) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 10).rotateX(Math.PI / 2), hubM); h.position.copy(w.position); h.position.z += s * 0.03; this.cart.add(h); this.wheels.push(h); }
    }
    saddles(this.cart, CART_H, [-17, -4, 9, 20]);
    const cb = makeBooster(); cb.rotation.z = -Math.PI / 2; cb.position.set(-BOOST_H / 2 + 2, CART_H + SADDLE + BR, 0); this.cart.add(cb); // nose at +x (toward the hangar)
    this.cart.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = true; o.receiveShadow = true; } });
    R.add(this.cart);

    // ---- at the pad (the beach shot): a booster standing on the mount ----
    const pb = makeBooster(); pb.position.set(PAD_AXIS[0], MOUNT_Y, PAD_AXIS[2]); R.add(pb);
    void glow; void ROAD_Z; void BASIN_Z;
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
    cam.fov = c.fov; cam.near = 0.05; cam.far = 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = new THREE.Vector3(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.1 + 2.5, 3, s.place === "ocean" ? 120 : 140);
    this.sun.position.copy(focus).addScaledVector(sunDir, 400); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 1; sc.far = 900; sc.updateProjectionMatrix();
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
    const showSun = s.light === "golden";
    this.sunDisc.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 950);
      this.sunDisc.quaternion.copy(cam.quaternion); this.sunDisc.scale.set(120, 120, 1);
    }
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = s.place === "ocean" || s.place === "beach" ? L.fogFar * 3 : L.fogFar * 1.8;
    scene.fog = this.fog; scene.background = null;

    // ---- moving parts ----
    const bp = bargeAt(id, t);
    this.barge.visible = bp.vis; this.barge.position.set(...bp.p); this.barge.rotation.set(bp.roll, bp.yaw, 0);
    // tugs: in the port shots, one nudging the port-side stern quarter, one at the starboard bow (pushing at an angle)
    const tugOn = id === 1 || id === 4 || id === 5;
    this.tugs.forEach((g, i) => {
      g.visible = tugOn;
      if (!tugOn) return;
      const [bx, by, bz] = bp.p;
      if (i === 0) { g.position.set(bx - 22, by * 0.8, bz + BARGE_W / 2 + 3.9); g.rotation.set(0, 0.32, 0.01 * Math.sin(t * 2)); }
      else { g.position.set(bx + 24, by * 0.8, bz - BARGE_W / 2 - 3.9); g.rotation.set(0, -0.3, 0.01 * Math.sin(t * 2 + 1)); }
    });
    const cx = cartX(id, t);
    this.cart.visible = id === 6 || id === 7;
    this.cart.position.set(cx, 0, ROAD_Z);
    const ang = -cx / 0.5; // wheel spin from distance travelled
    for (const w of this.wheels) w.rotation.z = ang;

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
      const [w, hh, k] = p.size ?? [300, 500, 0.5];
      ac.r = this.pool.req(p.key, w, hh, k, p.draw);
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
