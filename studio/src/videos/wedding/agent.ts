// Our own characters that are not people: the apron-wearing dance robot (screen face), the tin wind-up toy, and
// the effect cards of this short (confetti, steam, the planned-move dotted arc, sauce splats, music notes).
// Drawn with the same Pen (plum ink, two-tone fills) in the 600 x 1000 design canvas, soles at y = 975.
import { Pen, INK, mul, mix, ellPts, rrect, P2, thickAngle } from "./toon";

const rad = (d: number) => (d * Math.PI) / 180;
const SH: [number, number, number] = [0.72, 0.74, 0.84];
const SHELL = "#f4f1ea", JOINT = "#3fa7a0", JOINT_D = "#2c7f7a", SCREEN = "#1d2432", GLOW = "#7ff6ff";
const APRON = "#d9443b", STRAP = "#f7efe2";

export type RobotFace = "happy" | "star" | "closed" | "dots" | "wink" | "squint" | "wide" | "smug" | "spiral" | "heart" | "droop";
export type RobotPose = {
  /** shoulder angle from hanging (deg, + = arm swings outward/up), elbow bend (deg) */
  la: number; le: number; ra: number; re: number;
  sway?: number; head?: number; face?: RobotFace; sauce?: boolean; step?: number; blink?: number; light?: number;
  /** no apron (the shopper); basket in the far (left) hand; magnifying glass in the near (right) hand; screen look offset px */
  apron?: boolean; basket?: boolean | "R"; glass?: boolean; look?: number;
  /** a phone in the near hand; a pizza box held out in both hands; both hands over the screen (eyes covered) */
  phone?: boolean; box?: boolean; cover?: boolean;
  /** shops short: chest-panel / antenna colour, apron colour, santa hat, night cap, megaphone in the near hand, seated in a
   *  deckchair, a trophy held at the chest, a money sack hanging from the near hand (fullness 0..1) */
  tint?: string; apronCol?: string;
  /** arcade short: a hoodie (torso, sleeves, hood round the head) in this colour */
  hoodie?: string;
  /** wedding short: bridal veil + flower crown, tux torso + bow tie, bouquet / poem scroll / envelope in the near hand, baby bonnet */
  veil?: boolean; tux?: boolean; bouquet?: boolean; scroll?: boolean; envelope?: boolean; bonnet?: boolean; santa?: boolean; cap?: boolean; mega?: boolean; sit?: boolean; trophy?: boolean; sack?: number;
};

const limb = (p: Pen, a: P2, b: P2, w: number, col: string) => {
  p.stroke([a, b], w + 10, INK);
  p.stroke([a, b], w, col);
};
const rotP = (q: P2, a: number, c: P2): P2 => {
  const s = Math.sin(a), co = Math.cos(a);
  return [c[0] + (q[0] - c[0]) * co - (q[1] - c[1]) * s, c[1] + (q[0] - c[0]) * s + (q[1] - c[1]) * co];
};

/** the robot, ~1.3 m tall (design 375 .. 975) */
export const drawRobot = (p: Pen, P: RobotPose) => {
  const light = P.light ?? rad(-120), thick = thickAngle(light);
  const sway = rad(P.sway ?? 0), hip: P2 = [300, 830], step = P.step ?? 0;
  if (P.veil) {
    // the veil: a long sheer white drape falling from the crown behind the head and shoulders
    p.rot = [sway + rad(P.head ?? 0), 300, 640, (sway ? rotP([300, 640], sway, hip)[0] : 300) - 300, (sway ? rotP([300, 640], sway, hip)[1] : 640) - 640];
    const vl: P2[] = [[236, 440], [364, 440], [418, 560], [450, 760], [430, 860], [170, 860], [150, 760], [182, 560]];
    p.g.globalAlpha = 0.78; p.poly(vl, "#fbfbff", 0); p.g.globalAlpha = 1; p.poly(vl, null, 7);
    for (const x of [-60, 0, 60]) p.stroke([[300 + x * 0.4, 470], [300 + x * 1.6, 850]], 4, "rgba(150,160,200,0.45)");
    p.rot = null;
  }
  if (P.sit) {
    // a striped deckchair behind: wooden A-legs, a canvas sling from the seat up behind the torso
    const wood = "#b8814e";
    for (const [a, b] of [[[205, 905], [168, 975]], [[395, 905], [432, 975]], [[225, 935], [250, 975]], [[375, 935], [350, 975]]] as [P2, P2][]) { p.stroke([a, b], 26, INK); p.stroke([a, b], 14, wood); }
    const sl: P2[] = [[200, 640], [400, 640], [418, 910], [182, 910]];
    p.poly(sl, "#f4efe4", 9);
    p.clip(sl, () => { for (let i = 0; i < 5; i++) { const x = 182 + i * 50; p.poly([[x, 600], [x + 25, 600], [x + 25, 940], [x, 940]], "#3f7fbf", 0); } });
    p.poly(sl, null, 9);
    p.stroke([[190, 905], [410, 905]], 26, INK); p.stroke([[190, 905], [410, 905]], 14, wood);
    p.g.save(); p.g.translate(0, 105);
    // legs stick out forward: short stubs, feet splayed
    for (const side of [-1, 1]) {
      limb(p, [300 + side * 34, 835], [300 + side * 78, 868], 34, JOINT_D);
      const fp = ellPts(300 + side * 88, 872, 36, 18);
      p.gradFill(fp, "#3b4150", "#262a36", light); p.inkRing(fp, 7, thick);
    }
  }
  // ---- legs (not swayed): short, slightly apart, feet planted; step lifts one foot a little
  if (!P.sit) for (const side of [-1, 1]) {
    const up = Math.max(0, side * step) * 26;
    const top: P2 = [300 + side * 34, 835], ank: P2 = [300 + side * 40, 948 - up];
    limb(p, top, ank, 34, JOINT_D);
    const fp = ellPts(ank[0] + side * 6, 958 - up, 34, 17);
    p.gradFill(fp, "#3b4150", "#262a36", light); p.inkRing(fp, 7, thick);
  }
  // ---- upper body rotates about the hip
  p.rot = sway ? [sway, hip[0], hip[1]] : null;
  const shL: P2 = [228, 672], shR: P2 = [372, 672];
  const arm = (sh: P2, side: number, ang: number, el: number, front: boolean) => {
    // ang 0 = hanging straight down; positive swings outward (left arm to -x, right arm to +x)
    const a = rad(ang), L1 = 92, L2 = 86;
    const E: P2 = [sh[0] + side * Math.sin(a) * L1, sh[1] + Math.cos(a) * L1];
    const a2 = a + side * 0 + rad(el) * side;
    const Hd: P2 = [E[0] + side * Math.sin(a2) * L2, E[1] + Math.cos(a2) * L2];
    limb(p, sh, E, 28, P.hoodie ?? SHELL); limb(p, E, Hd, 26, P.hoodie ?? SHELL);
    p.ell(E[0], E[1], 17, 17, P.hoodie ? mul(P.hoodie, [0.8, 0.8, 0.86]) : JOINT, 6);
    p.ell(Hd[0], Hd[1], 22, 22, front && P.sauce ? "#e9e2d6" : "#e9e2d6", 7);
    if (front && P.sauce) {
      p.ell(Hd[0] + 4, Hd[1] + 2, 16, 12, "#d0782e", 0);
      p.ell(Hd[0] - 8, Hd[1] + 12, 6, 10, "#c4642a", 0);
      p.ell(Hd[0] - 8, Hd[1] + 24, 4, 5, "#c4642a", 0);
      for (const [dx, dy] of [[-4, -2], [8, 4], [2, 8], [12, -4]]) p.ell(Hd[0] + dx, Hd[1] + dy, 2.5, 1.6, "#7a2a14", 0);
    }
    return Hd;
  };
  // far (left) arm behind the torso
  const hL = P.cover ? shL : arm(shL, -1, P.la, P.le, false);
  // torso shell
  const tp = rrect(222, 640, 378, 852, 58);
  const TS = P.hoodie ?? (P.tux ? "#2e3346" : SHELL);
  p.gradFill(tp, TS, mul(TS, SH), light);
  p.inkRing(tp, 9, thick);
  // apron: bib + skirt, neck strap, waist ties, pocket
  if (P.tux) {
    // tuxedo: white shirt V, lapels, two buttons, a black bow tie at the collar
    p.poly([[262, 646], [338, 646], [300, 760]], "#fbfaf6", 6);
    for (const sx of [-1, 1]) p.poly([[300 + sx * 38, 646], [300 + sx * 70, 648], [300 + sx * 16, 770]], "#3d4460", 6);
    p.dot(300, 790, 8, "#c9ccd8"); p.dot(300, 820, 8, "#c9ccd8");
    p.poly([[300, 664], [258, 644], [258, 688]], "#1d1f2a", 6); p.poly([[300, 664], [342, 644], [342, 688]], "#1d1f2a", 6); p.ell(300, 666, 11, 11, "#1d1f2a", 5);
    p.ell(338, 700, 12, 12, "#ff6f91", 4);
  } else if (P.hoodie) {
    // hoodie: kangaroo pocket + two drawstrings
    p.poly([[252, 780], [348, 780], [362, 836], [238, 836]], mul(P.hoodie, [0.86, 0.86, 0.9]), 6);
    for (const sx of [-1, 1]) { p.stroke([[300 + sx * 22, 648], [300 + sx * 26, 712]], 8, "#f4f1ea"); p.dot(300 + sx * 26, 716, 7, "#f4f1ea"); }
    p.ell(300, 752, 16, 16, P.tint ?? "#7ff6ff", 5);
  } else if (P.apron !== false) {
  p.band([[256, 640], [300, 610], [344, 640]], STRAP, 10, 3);
  const ap: P2[] = [[248, 700], [352, 700], [356, 760], [372, 770], [366, 895], [234, 895], [228, 770], [244, 760]];
  const AP = P.apronCol ?? APRON;
  p.gradFill(ap, AP, mul(AP, SH), light);
  p.inkRing(ap, 7, thick, 0.3);
  p.band([[226, 768], [374, 768]], STRAP, 9, 3);
  p.poly(rrect(270, 800, 330, 850, 8), mul(AP, [0.86, 0.86, 0.9]), 5);
  p.dot(300, 730, 9, "#f7d24a"); p.dot(300, 730, 4, INK);
  } else {
    // shopper: a teal chest panel with a round blue status light
    const cp = rrect(252, 690, 348, 790, 18);
    const TC = P.tint ?? "#57c4bd";
    p.gradFill(cp, TC, mul(TC, SH), light); p.inkRing(cp, 6, thick, 0.3);
    p.ell(300, 740, 20, 20, "#7ff6ff", 5);
  }
  const basket = (hand: P2) => {
    // a red shopping basket hanging from a hand
    const bx = hand[0], by = hand[1] + 16;
    p.arc(bx, by + 10, 34, 34, 200, 340, 9, INK);
    const bk: P2[] = [[bx - 54, by + 14], [bx + 54, by + 14], [bx + 42, by + 84], [bx - 42, by + 84]];
    p.gradFill(bk, "#e8483c", mul("#e8483c", SH), light); p.inkRing(bk, 7, thick);
    for (const dx of [-26, 0, 26]) p.stroke([[bx + dx, by + 26], [bx + dx * 0.85, by + 74]], 6, "#a8302a");
  };
  if (P.basket === true) basket(hL);
  // near (right) arm in front
  const hR = P.cover ? shR : arm(shR, 1, P.ra, P.re, true);
  if (P.phone && !P.cover) {
    const ph = rrect(hR[0] - 26, hR[1] - 74, hR[0] + 26, hR[1] + 14, 10);
    p.poly(ph, "#2b2f3a", 7); p.poly(rrect(hR[0] - 18, hR[1] - 64, hR[0] + 18, hR[1] + 2, 5), "#7ff6ff", 0);
    p.ell(hR[0], hR[1] + 6, 22, 22, "#e9e2d6", 7);
  }
  if (P.basket === "R") basket(hR);
  if (P.bouquet && !P.cover) {
    // a round bouquet held up from the near hand: leaves, red/pink/white flowers, a ribbon
    const bx = hR[0] - 4, by = hR[1] - 46;
    for (const [dx, dy] of [[-38, 10], [38, 14], [0, 34]]) p.ell(bx + dx, by + dy, 26, 16, "#4f9f52", 6, 0, 360, dx * 0.8);
    for (const [dx, dy, c] of [[-24, -8, "#ff6f91"], [22, -12, "#ffffff"], [0, -30, "#e8483c"], [-4, 8, "#ffd0e0"], [28, 12, "#ff6f91"], [-30, 16, "#ffffff"]] as [number, number, string][]) {
      p.ell(bx + dx, by + dy, 21, 21, c, 6); p.dot(bx + dx, by + dy, 6, "#f7d24a");
    }
    p.poly([[hR[0] - 10, hR[1] - 6], [hR[0] + 10, hR[1] - 6], [hR[0] + 22, hR[1] + 40], [hR[0] - 22, hR[1] + 40]], "#ffffff", 5);
    p.ell(hR[0], hR[1], 22, 22, "#e9e2d6", 7);
  }
  if (P.scroll && !P.cover) {
    // an unrolled poem scroll held up beside the head: cream sheet, rolled ends, scribble lines and a heart
    const x0 = hR[0] - 10, y0 = hR[1] - 170;
    p.poly([[x0, y0], [x0 + 120, y0 + 6], [x0 + 116, y0 + 168], [x0 - 4, y0 + 162]], "#fbf3dc", 7);
    p.ell(x0 + 60, y0 + 2, 64, 12, "#e8d6a8", 6); p.ell(x0 + 56, y0 + 166, 64, 12, "#e8d6a8", 6);
    for (let i = 0; i < 4; i++) p.stroke([[x0 + 16, y0 + 36 + i * 26], [x0 + 96 - (i % 2) * 22, y0 + 38 + i * 26]], 6, "#8a7a9a");
    p.poly([[x0 + 86, y0 + 142], [x0 + 72, y0 + 128], [x0 + 74, y0 + 118], [x0 + 82, y0 + 117], [x0 + 86, y0 + 123], [x0 + 90, y0 + 117], [x0 + 98, y0 + 118], [x0 + 100, y0 + 128]], "#ff4f7a", 0);
    p.ell(hR[0], hR[1], 22, 22, "#e9e2d6", 7);
  }
  if (P.envelope && !P.cover) {
    // a white envelope with a red heart seal, held out from the near hand
    const ex = hR[0] + 10, ey = hR[1] - 40;
    const ev = rrect(ex - 70, ey - 46, ex + 70, ey + 46, 6);
    p.poly(ev, "#fbfaf4", 7); p.stroke([[ex - 66, ey - 42], [ex, ey + 6], [ex + 66, ey - 42]], 6, "#c9c4b8");
    p.poly([[ex, ey + 22], [ex - 18, ey + 4], [ex - 16, ey - 8], [ex - 7, ey - 11], [ex, ey - 3], [ex + 7, ey - 11], [ex + 16, ey - 8], [ex + 18, ey + 4]], "#e8483c", 4);
    p.ell(hR[0], hR[1], 22, 22, "#e9e2d6", 7);
  }
  if (P.glass) {
    // a chunky magnifying glass held up from the near hand (handle down-right, lens up-left of the hand)
    p.stroke([[hR[0], hR[1]], [hR[0] - 40, hR[1] - 58]], 22, INK); p.stroke([[hR[0], hR[1]], [hR[0] - 40, hR[1] - 58]], 12, "#a0603a");
    p.ell(hR[0] - 62, hR[1] - 100, 44, 44, "rgba(190,240,255,0.55)", 0); p.ell(hR[0] - 62, hR[1] - 100, 44, 44, null, 12);
    p.arc(hR[0] - 70, hR[1] - 108, 26, 26, 200, 260, 6, "#ffffff");
  }
  for (const s of [shL, shR]) p.ell(s[0], s[1], 21, 21, JOINT, 7);
  // ---- head: tilts about the neck on top of the sway
  const neck: P2 = [300, 640];
  const nk = sway ? rotP(neck, sway, hip) : neck;
  p.rot = [sway + rad(P.head ?? 0), 300, 640, nk[0] - 300, nk[1] - 640];
  p.poly(rrect(282, 600, 318, 646, 8), JOINT_D, 6);
  if (P.hoodie) { const hb = rrect(190, 424, 410, 652, 92); p.gradFill(hb, P.hoodie, mul(P.hoodie, SH), light); p.inkRing(hb, 9, thick); }
  const hp = rrect(214, 455, 386, 612, 62);
  p.gradFill(hp, SHELL, mul(SHELL, SH), light);
  p.inkRing(hp, 9, thick);
  for (const s of [-1, 1]) p.ell(300 + s * 88, 534, 13, 30, JOINT, 6);
  if (P.hoodie) {
    // the hood's front rim over the top of the head
    const rim: P2[] = [[204, 520], [206, 470], [236, 438], [300, 426], [364, 438], [394, 470], [396, 520], [378, 486], [350, 462], [300, 454], [250, 462], [222, 486]];
    p.gradFill(rim, P.hoodie, mul(P.hoodie, SH), light); p.inkRing(rim, 8, thick);
  }
  if (!P.santa && !P.cap && !P.hoodie && !P.veil && !P.bonnet) { p.stroke([[300, 455], [300, 420]], 7, INK); p.dot(300, 414, 12, P.tint ?? "#f7d24a"); p.ell(300, 414, 12, 12, null, 5); }
  const sp = rrect(236, 480, 364, 590, 40);
  p.poly(sp, SCREEN, 6);
  // face on the screen (unlit glow colours; never outlined)
  const face = P.face ?? "happy", blink = P.blink ?? 0, ex = 34, ey = 528;
  const g = p.g;
  const arcEye = (x: number, up: boolean) => p.arc(x, ey + (up ? 6 : -4), 15, 12, up ? 200 : 20, up ? 340 : 160, 8, GLOW);
  if (blink > 0.6 || face === "closed") { arcEye(300 - ex, true); arcEye(300 + ex, true); }
  else if (face === "star") {
    for (const s of [-1, 1]) {
      const pts: P2[] = [];
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 8 : 19, a = rad(-90 + i * 36); pts.push([300 + s * ex + r * Math.cos(a), ey + r * Math.sin(a)]); }
      p.poly(pts, "#ffe66b", 0);
    }
  } else if (face === "dots") { for (const s of [-1, 1]) p.ell(300 + s * ex, ey, 10, blink > 0.2 ? 4 : 13, GLOW, 0); }
  else if (face === "wink") { arcEye(300 - ex, true); p.ell(300 + ex, ey, 10, 13, GLOW, 0); }
  else if (face === "squint") {
    // suspicious: two flat narrowed eyes, one brow slanted down
    const lx = P.look ?? 0;
    for (const s2 of [-1, 1]) p.poly(rrect(300 + s2 * ex + lx - 16, ey - 3, 300 + s2 * ex + lx + 16, ey + 5, 3), GLOW, 0);
    p.stroke([[300 - ex - 18 + lx, ey - 22], [300 - ex + 16 + lx, ey - 13]], 6, GLOW); p.stroke([[300 + ex - 16 + lx, ey - 15], [300 + ex + 18 + lx, ey - 17]], 6, GLOW);
  }
  else if (face === "wide") { for (const s2 of [-1, 1]) { p.ell(300 + s2 * ex, ey - 2, 17, 19, null, 6); p.g.strokeStyle = GLOW; } for (const s2 of [-1, 1]) { p.arc(300 + s2 * ex, ey - 2, 16, 18, 0, 360, 6, GLOW); p.ell(300 + s2 * ex, ey - 2, 6, 6, GLOW, 0); } }
  else if (face === "spiral") {
    for (const s2 of [-1, 1]) { const cx = 300 + s2 * ex, pts: P2[] = []; for (let i = 0; i <= 40; i++) { const a = i * 0.42 + (P.look ?? 0), r = 2 + i * 0.45; pts.push([cx + r * Math.cos(a), ey + r * Math.sin(a)]); } p.stroke(pts, 5, GLOW); }
  }
  else if (face === "heart") {
    for (const s2 of [-1, 1]) { const cx = 300 + s2 * ex; p.poly([[cx, ey + 16], [cx - 18, ey - 2], [cx - 16, ey - 14], [cx - 7, ey - 17], [cx, ey - 9], [cx + 7, ey - 17], [cx + 16, ey - 14], [cx + 18, ey - 2]], "#ff8fb0", 0); }
  }
  else if (face === "droop") { for (const s2 of [-1, 1]) { p.poly(rrect(300 + s2 * ex - 16, ey + 2, 300 + s2 * ex + 16, ey + 10, 4), GLOW, 0); p.stroke([[300 + s2 * ex - 16, ey - 6 + s2 * 0], [300 + s2 * ex + 16, ey - 2]], 5, GLOW); } }
  else if (face === "smug") { for (const s2 of [-1, 1]) p.arc(300 + s2 * ex, ey + 4, 15, 9, 200, 340, 8, GLOW); p.stroke([[300 - ex - 16, ey - 20], [300 - ex + 14, ey - 24]], 6, GLOW); p.stroke([[300 + ex - 14, ey - 26], [300 + ex + 16, ey - 18]], 6, GLOW); }
  else { arcEye(300 - ex, true); arcEye(300 + ex, true); }
  // mouth: smile, a flat line when suspicious, an O when startled, a lopsided grin when smug
  if (face === "squint") p.stroke([[284, 562], [316, 560]], 7, GLOW);
  else if (face === "spiral") p.arc(300, 566, 14, 8, 200, 340, 7, GLOW);
  else if (face === "droop") p.arc(300, 572, 22, 10, 200, 340, 7, GLOW);
  else if (face === "heart") p.arc(300, 550, 28, 20, 15, 165, 8, GLOW);
  else if (face === "wide") p.ell(300, 564, 11, 13, null, 7), p.arc(300, 564, 10, 12, 0, 360, 7, GLOW);
  else if (face === "smug") p.arc(308, 552, 22, 12, 20, 150, 8, GLOW);
  else p.arc(300, 552, 26, 16, 15, 165, 8, GLOW);
  if (face === "star") { g.globalAlpha = 0.9; p.ell(300 - 60, 566, 9, 6, "#ff8fb0", 0); p.ell(300 + 60, 566, 9, 6, "#ff8fb0", 0); g.globalAlpha = 1; }
  if (P.veil) {
    // flower crown along the top of the head
    for (let i = 0; i < 7; i++) { const a = rad(200 + i * 23.3), x = 300 + 98 * Math.cos(a), y = 470 + 40 * Math.sin(a) + 8; p.ell(x, y, 17, 17, ["#ff6f91", "#ffffff", "#ffd0e0"][i % 3], 5); p.dot(x, y, 5, "#f7d24a"); }
  }
  if (P.bonnet) {
    // a pink baby bonnet framing the head, ribbon bow under the chin
    const bn: P2[] = [[200, 560], [196, 480], [230, 432], [300, 414], [370, 432], [404, 480], [400, 560], [380, 520], [360, 470], [300, 454], [240, 470], [220, 520]];
    p.gradFill(bn, "#ffb3cf", mul("#ffb3cf", SH), light); p.inkRing(bn, 8, thick);
    p.poly([[300, 620], [262, 604], [262, 640]], "#ff6f91", 5); p.poly([[300, 620], [338, 604], [338, 640]], "#ff6f91", 5); p.ell(300, 621, 10, 10, "#ff6f91", 4);
  }
  if (P.santa) {
    // red santa hat flopping to the right, white fur band, pompom
    const hat: P2[] = [[222, 474], [250, 420], [300, 392], [360, 400], [420, 430], [452, 478], [430, 470], [384, 448], [378, 474]];
    p.gradFill(hat, "#e2453c", mul("#e2453c", SH), light); p.inkRing(hat, 8, thick);
    p.poly(rrect(204, 456, 396, 498, 20), "#fbf8f2", 8);
    p.ell(450, 488, 26, 26, "#fbf8f2", 8);
  }
  if (P.cap) {
    // a striped night cap flopping to the left, pompom
    const cap: P2[] = [[378, 474], [356, 416], [300, 394], [240, 404], [186, 440], [150, 500], [176, 488], [216, 452], [222, 474]];
    p.gradFill(cap, "#5b8fd9", mul("#5b8fd9", SH), light);
    p.clip(cap, () => { for (let i = 0; i < 5; i++) p.stroke([[150 + i * 56, 380], [110 + i * 56, 520]], 16, "#cfe0ff"); });
    p.inkRing(cap, 8, thick);
    p.poly(rrect(212, 458, 388, 494, 18), "#cfe0ff", 8);
    p.ell(150, 506, 24, 24, "#fbf8f2", 8);
  }
  p.rot = null;
  if (P.cover) {
    // both arms fold up, the hands flat over the screen eyes
    for (const side of [-1, 1]) {
      const sh: P2 = side < 0 ? shL : shR, E: P2 = [300 + side * 128, 640], Hd: P2 = [300 + side * 36, 540];
      limb(p, sh, E, 28, SHELL); limb(p, E, Hd, 26, SHELL);
      p.ell(E[0], E[1], 17, 17, JOINT, 6);
      p.ell(Hd[0], Hd[1], 34, 30, "#e9e2d6", 7);
      for (let k = -1; k <= 1; k++) p.stroke([[Hd[0] - side * 4 + k * 14, Hd[1] - 22], [Hd[0] - side * 4 + k * 14, Hd[1] - 40]], 16, INK), p.stroke([[Hd[0] - side * 4 + k * 14, Hd[1] - 22], [Hd[0] - side * 4 + k * 14, Hd[1] - 40]], 8, "#e9e2d6");
    }
  }
  if (P.box) {
    // a pizza box held out at chest height in both hands (lid closed, a pizza badge on top)
    const bx = rrect(186, 690, 414, 770, 8);
    p.gradFill(bx, "#f2e2c0", mul("#f2e2c0", SH), light); p.inkRing(bx, 8, thick);
    p.stroke([[190, 712], [410, 712]], 6, "#c9a878");
    p.poly([[262, 722], [338, 722], [300, 764]], "#ffd84a", 6); p.stroke([[262, 722], [338, 722]], 10, "#d89a4a");
    p.dot(290, 734, 6, "#d8452f"); p.dot(308, 742, 6, "#d8452f"); p.dot(299, 752, 4, "#d8452f");
    for (const side of [-1, 1]) p.ell(300 + side * 116, 740, 22, 22, "#e9e2d6", 7);
  }
  if (P.trophy) {
    // a gold cup held at the chest in both hands
    const gold = "#f2c43a", gd = "#c99a22";
    p.poly([[262, 820], [338, 820], [330, 800], [270, 800]], gd, 7);
    p.poly(rrect(286, 760, 314, 804, 6), gold, 6);
    const cup: P2[] = [[236, 650], [364, 650], [356, 712], [330, 750], [270, 750], [244, 712]];
    p.gradFill(cup, gold, gd, light); p.inkRing(cup, 8, thick);
    for (const s2 of [-1, 1]) p.arc(300 + s2 * 70, 690, 30, 34, s2 < 0 ? 90 : -90, s2 < 0 ? 270 : 90, 12, INK);
    p.arc(300 - 2, 676, 22, 22, 200, 300, 7, "#fff3c0");
    for (const side of [-1, 1]) p.ell(300 + side * 92, 702, 22, 22, "#e9e2d6", 7);
  }
  if (P.mega && !P.cover) {
    // a megaphone from the near hand, bell pointing up-right
    const a = rad(-76), c = Math.cos(a), s2 = Math.sin(a), at2 = (u: number, v: number): P2 => [hR[0] + u * c - v * s2, hR[1] + u * s2 + v * c];
    p.poly([at2(-14, -14), at2(30, -14), at2(30, 30), at2(10, 30), at2(10, 14), at2(-14, 14)], "#3b4150", 7);
    p.poly([at2(20, -20), at2(60, -24), at2(190, -78), at2(190, 78), at2(60, 24), at2(20, 20)], "#e2453c", 9);
    p.ell(at2(190, 0)[0], at2(190, 0)[1], 26, 80, "#f4f1ea", 9, 0, 360, -76);
    p.ell(at2(194, 0)[0], at2(194, 0)[1], 14, 56, "#3b4150", 0, 0, 360, -76);
    p.ell(hR[0], hR[1], 22, 22, "#e9e2d6", 7);
  }
  if (P.sack !== undefined) {
    // a burlap money sack hanging from the near hand; it shrinks as it empties
    const k = 0.45 + 0.55 * P.sack, cx = hR[0] + 6, cy = hR[1] + 30 + 62 * k, r = 66 * k + 18;
    const sk: P2[] = ellPts(cx, cy, r, r * 0.92);
    p.gradFill(sk, "#c8a46a", "#9c7a44", light); p.inkRing(sk, 8, thick);
    p.poly([[cx - 18, hR[1] + 8], [cx + 18, hR[1] + 8], [cx + 26, cy - r + 10], [cx - 26, cy - r + 10]], "#c8a46a", 7);
    p.band([[cx - 28, cy - r + 8], [cx + 28, cy - r + 8]], "#7a5a34", 8, 3);
    if (k > 0.55) for (const [dx, rt] of [[-22, -0.35], [16, 0.3]] as [number, number][]) { // green bills peeking out of the mouth
      const bc = Math.cos(rt), bs = Math.sin(rt), m = (u: number, v: number): P2 => [cx + dx + u * bc - v * bs, cy - r + 4 + u * bs + v * bc];
      p.poly([m(-20, -46), m(20, -46), m(20, 4), m(-20, 4)], "#7ccf7a", 6); p.ell(m(0, -21)[0], m(0, -21)[1], 9, 9, "#4f9f52", 0);
    }
    p.ell(hR[0], hR[1], 22, 22, "#e9e2d6", 7);
  }
  if (P.sit) p.g.restore();
};

// ---------------- wind-up toy (our own: a round tin bird on two wire legs, key in its back) ----------------
const TIN = "#e8533f", TIN2 = "#f6c445", KEY = "#c9ccd2";
/** canvas 600 x 600, feet at y = 560; phase 0..1 per step pair, key turn angle, stopped = legs together */
export const drawToy = (p: Pen, phase: number, keyAng: number, stopped: boolean, light = rad(-120)) => {
  const thick = thickAngle(light), two = Math.PI * 2;
  const bob = stopped ? 0 : 10 * Math.abs(Math.sin(two * phase));
  const tilt = stopped ? 0 : rad(5 * Math.sin(two * phase));
  // legs: thin wire with big flat feet, alternating
  for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
    const up = stopped ? 0 : Math.max(0, Math.sin(two * (phase + ph))) * 34;
    const fx = 300 + side * 44 + (stopped ? 0 : 26 * Math.cos(two * (phase + ph))), fy = 548 - up;
    p.stroke([[300 + side * 30, 430 - bob], [fx, fy]], 16, INK);
    p.stroke([[300 + side * 30, 430 - bob], [fx, fy]], 7, "#7d848c");
    p.ell(fx + 22, fy + 8, 40, 14, TIN2, 7);
  }
  p.rot = [tilt, 300, 440 - bob];
  // key (behind, sticking out the left)
  const ks = Math.abs(Math.cos(keyAng));
  p.band([[150, 330 - bob], [100, 330 - bob]], KEY, 16, 5);
  p.ell(78, 330 - bob, 14 + 26 * ks, 44, KEY, 7);
  p.ell(78, 330 - bob, 4 + 8 * ks, 16, "#9aa0a8", 0);
  // body: round tin egg with a stripe, wing, tail
  const bp = ellPts(300, 330 - bob, 160, 130);
  p.gradFill(bp, TIN, mul(TIN, SH), light);
  p.clip(bp, () => {
    p.band([[120, 380 - bob], [480, 380 - bob]], TIN2, 26, 0);
    for (let i = 0; i < 7; i++) p.dot(170 + i * 45, 380 - bob, 6, "#fff4d8");
  });
  p.inkRing(bp, 10, thick);
  p.poly([[160, 300 - bob], [92, 262 - bob], [118, 318 - bob]], TIN2, 8);
  const wp = ellPts(290, 340 - bob, 70, 44, 0, 360, -15);
  p.poly(wp, mix(TIN, INK, 0.18), 8);
  // head bump + eye + beak
  p.ell(400, 250 - bob, 70, 62, TIN, 9);
  p.dot(418, 238 - bob, 13, INK); p.dot(423, 233 - bob, 4, "#ffffff");
  p.poly([[462, 252 - bob], [520, 266 - bob], [462, 282 - bob]], TIN2, 7);
  p.rot = null;
};

// ---------------- effect cards ----------------
export const fxConfetti = (p: Pen, seed: number) => {
  const cols = ["#ffd34d", "#ff6f91", "#5ad1c9", "#8f7bff", "#ffffff", "#ff9a3c"];
  for (let i = 0; i < 26; i++) {
    const r1 = Math.sin(seed * 91.7 + i * 12.9898) * 43758.5453, r = r1 - Math.floor(r1);
    const r2 = Math.sin(seed * 31.3 + i * 78.233) * 12543.11, q = r2 - Math.floor(r2);
    const x = 40 + r * 420, y = 40 + q * 420, a = r * 6.28;
    const pts: P2[] = [[-12, -6], [12, -6], [12, 6], [-12, 6]].map(([u, v]) => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)] as P2);
    p.poly(pts, cols[i % cols.length], 3);
  }
};
export const fxSteam = (p: Pen) => {
  const g = p.g;
  for (const [x, y, r, a] of [[128, 190, 70, 0.32], [100, 120, 56, 0.26], [150, 70, 44, 0.2], [120, 230, 50, 0.3]] as const) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(255,252,246,${a})`); gr.addColorStop(1, "rgba(255,252,246,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
  }
};
/** the dance as a plan: a dotted arc ahead of the hand (canvas 512 x 512, arc centre 256,256, radius 200) */
export const fxPlanArc = (p: Pen, a0: number, a1: number, n: number) => {
  const N = 14;
  for (let i = 0; i < Math.min(n, N); i++) {
    const a = rad(a0 + ((a1 - a0) * i) / (N - 1)), b = a + rad(((a1 - a0) / (N - 1)) * 0.55);
    const pts: P2[] = [[256 + 210 * Math.cos(a), 256 + 210 * Math.sin(a)], [256 + 210 * Math.cos(b), 256 + 210 * Math.sin(b)]];
    p.stroke(pts, 30, INK); p.stroke(pts, 16, "#ffe66b");
  }
  if (n >= N) {
    const a = rad(a1 + 6), x = 256 + 210 * Math.cos(a), y = 256 + 210 * Math.sin(a), t = a + Math.PI / 2; // tangent (clockwise)
    const tip: P2 = [x + 46 * Math.cos(t), y + 46 * Math.sin(t)];
    const l: P2 = [x + 30 * Math.cos(a), y + 30 * Math.sin(a)], r: P2 = [x - 30 * Math.cos(a), y - 30 * Math.sin(a)];
    p.poly([tip, l, r], "#ffe66b", 8);
  }
};
/** impact star: fat jagged yellow-white burst with ink, popping then shrinking */
export const fxPow = (p: Pen, t: number) => {
  const k = t < 0.3 ? 0.6 + 1.3 * t : 1 - 0.5 * (t - 0.3);
  const star = (R: number, r: number, n: number, rot: number): P2[] => Array.from({ length: n * 2 }, (_, i) => {
    const a = rot + (i * Math.PI) / n, rr = i % 2 ? r : R * (0.85 + 0.15 * Math.sin(i * 7.3));
    return [256 + rr * Math.cos(a), 256 + rr * Math.sin(a)] as P2;
  });
  p.poly(star(230 * k, 120 * k, 9, 0.2), "#ffd23c", 12);
  p.poly(star(140 * k, 72 * k, 9, 0.5), "#fff8d8", 0);
};
export const fxSplat = (p: Pen, seed: number) => {
  p.ell(128, 128, 70, 46, "#c4642a", 0);
  for (let i = 0; i < 7; i++) { const a = seed + i * 0.9, d = 70 + 30 * Math.sin(i * 3.1 + seed); p.ell(128 + d * Math.cos(a), 128 + 0.66 * d * Math.sin(a), 11, 8, "#c4642a", 0); }
  p.ell(110, 118, 22, 12, "#e08a44", 0);
  for (let i = 0; i < 9; i++) p.ell(100 + (i * 37) % 60, 110 + (i * 23) % 40, 4, 2.5, "#7a2a14", 0);
};
export const fxMusic = (p: Pen, kind: number) => {
  const col = "#2d2140";
  if (kind % 2) { p.ell(70, 190, 34, 26, col, 0, 0, 360, -20); p.stroke([[100, 182], [104, 50]], 12, col); p.stroke([[104, 50], [170, 80], [170, 120]], 14, col); }
  else { p.ell(60, 200, 30, 23, col, 0, 0, 360, -20); p.ell(170, 175, 30, 23, col, 0, 0, 360, -20); p.stroke([[86, 192], [90, 70], [196, 46], [196, 168]], 12, col); p.stroke([[90, 74], [196, 50]], 22, col); }
};
export const fxShake = (p: Pen) => { // little motion ticks around an impact
  for (let i = 0; i < 6; i++) { const a = rad(-160 + i * 28); p.stroke([[128 + 70 * Math.cos(a), 128 + 70 * Math.sin(a)], [128 + 118 * Math.cos(a), 128 + 118 * Math.sin(a)]], 12, INK); }
};
