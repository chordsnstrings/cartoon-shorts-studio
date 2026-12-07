// Screen pictures for the in-game concert short (canvas textures, no text): the LED wall (the masked captain's glowing
// mask emblem / the star show: a gold star with rays and notes), the side screens (equaliser bars / a face-scan
// wireframe with tracking dots = motion capture, a generic face, not a likeness).
import { ctex } from "./paint";

const star = (g: CanvasRenderingContext2D, cx: number, cy: number, R: number, col: string) => {
  g.fillStyle = col; g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? R * 0.45 : R; g.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)); }
  g.closePath(); g.fill();
};
export const ledTex = (mode: "mask" | "star" | "scan", k: number) => ctex(`led_${mode}_${k}`, 1024, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, mode === "mask" ? "#2a1450" : "#3a1460"); gr.addColorStop(1, mode === "mask" ? "#0e0a24" : "#14103a");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  // rays
  g.save(); g.translate(512, 256);
  for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.fillStyle = i % 2 ? (mode === "mask" ? "rgba(140,90,255,0.35)" : "rgba(255,120,220,0.35)") : "rgba(120,240,255,0.18)"; g.beginPath(); g.moveTo(0, 0); g.lineTo(700, -60 - 20 * k); g.lineTo(700, 60 + 20 * k); g.fill(); }
  g.restore();
  if (mode === "scan") {
    for (const cx of [340, 684]) {
      const cy = 220, rx = 80, ry = 108;
      g.fillStyle = "rgba(10,20,50,0.85)"; g.fillRect(cx - 130, 60, 260, 330);
      g.strokeStyle = "#7ff6ff"; g.lineWidth = 6; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 6.283); g.stroke();
      g.lineWidth = 2.5;
      for (let i = 1; i < 5; i++) { const w = rx * (i / 5); g.beginPath(); g.ellipse(cx, cy, w, ry, 0, 0, 6.283); g.stroke(); }
      for (let i = 1; i < 6; i++) { const yy = cy - ry + (2 * ry * i) / 6, w = rx * Math.sqrt(1 - ((yy - cy) / ry) ** 2); g.beginPath(); g.moveTo(cx - w, yy); g.lineTo(cx + w, yy); g.stroke(); }
      g.lineWidth = 6; g.strokeStyle = "#ffffff";
      for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(cx + sd * 32, cy - 18, 16, 9, 0, 0, 6.283); g.stroke(); }
      g.beginPath(); g.moveTo(cx, cy - 8); g.lineTo(cx - 8, cy + 26); g.lineTo(cx + 6, cy + 28); g.stroke();
      g.beginPath(); g.arc(cx, cy + 46, 26, 0.2, Math.PI - 0.2); g.stroke();
      [[cx - 32, cy - 18], [cx + 32, cy - 18], [cx, cy + 28], [cx - 26, cy + 56], [cx + 26, cy + 56], [cx - 55, cy - 50], [cx + 55, cy - 50]].forEach(([x, y], i) => { g.fillStyle = (i + k) % 3 === 0 ? "#ffffff" : "#ff7ad9"; g.beginPath(); g.arc(x, y, 7, 0, 6.283); g.fill(); });
      const sy = 80 + ((k * 75) % 290); g.fillStyle = "rgba(127,246,255,0.35)"; g.fillRect(cx - 130, sy, 260, 14);
      g.strokeStyle = "#ffffff"; g.lineWidth = 6;
      for (const [x, y, dx, dy] of [[cx - 122, 70, 1, 1], [cx + 122, 70, -1, 1], [cx - 122, 380, 1, -1], [cx + 122, 380, -1, -1]]) { g.beginPath(); g.moveTo(x, y + dy * 36); g.lineTo(x, y); g.lineTo(x + dx * 36, y); g.stroke(); }
    }
  } else if (mode === "mask") {
    for (const [x, y] of [[140, 120], [884, 120], [140, 400], [884, 400]]) star(g, x, y, 34 + 4 * ((k + x) % 2), "#7ff6ff");
  } else {
    for (const [x, y] of [[120, 260], [904, 260]]) { star(g, x, y, 70 + 8 * k, "#ffd84a"); star(g, x, y, 36, "#fff6c8"); }
    g.fillStyle = "#ffffff";
    for (const [x, y] of [[180, 160], [840, 150], [230, 380], [800, 370]]) { g.beginPath(); g.ellipse(x, y, 26, 19, -0.35, 0, 6.283); g.fill(); g.fillRect(x + 18, y - 84, 10, 84); g.fillRect(x + 18, y - 84, 40, 12); }
  }
  g.fillStyle = "rgba(0,0,0,0.18)"; for (let y = 0; y < 512; y += 6) g.fillRect(0, y, 1024, 2);
});
export const eqTex = (k: number) => ctex(`eq_${k}`, 512, 832, (g) => {
  g.fillStyle = "#120e2a"; g.fillRect(0, 0, 512, 832);
  const cols = ["#7ff6ff", "#ff7ad9", "#ffd84a"];
  for (let i = 0; i < 7; i++) {
    const h = 160 + 420 * Math.abs(Math.sin(i * 1.9 + k * 1.3));
    g.fillStyle = cols[i % 3];
    for (let y = 760; y > 760 - h; y -= 40) g.fillRect(40 + i * 64, y - 30, 48, 30);
  }
  g.fillStyle = "rgba(0,0,0,0.2)"; for (let y = 0; y < 832; y += 6) g.fillRect(0, y, 512, 2);
});
export const scanTex = (k: number) => ctex(`scan_${k}`, 512, 832, (g) => {
  g.fillStyle = "#0c1430"; g.fillRect(0, 0, 512, 832);
  g.strokeStyle = "rgba(127,246,255,0.18)"; g.lineWidth = 2;
  for (let x = 0; x < 512; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 832); g.stroke(); }
  for (let y = 0; y < 832; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  // generic wireframe head: oval + mesh lines + tracking dots
  const cx = 256, cy = 380, rx = 170, ry = 230;
  g.strokeStyle = "#7ff6ff"; g.lineWidth = 7; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 6.283); g.stroke();
  g.lineWidth = 3;
  for (let i = 1; i < 6; i++) { const yy = cy - ry + (2 * ry * i) / 6, w = rx * Math.sqrt(1 - ((yy - cy) / ry) ** 2); g.beginPath(); g.ellipse(cx, yy, w, 14, 0, 0, Math.PI); g.stroke(); }
  for (let i = 1; i < 5; i++) { const w = rx * (i / 5); g.beginPath(); g.ellipse(cx, cy, w, ry, 0, 0, 6.283); g.stroke(); }
  const dots: [number, number][] = [[cx - 70, cy - 40], [cx + 70, cy - 40], [cx - 100, cy - 90], [cx + 100, cy - 90], [cx, cy + 20], [cx - 60, cy + 110], [cx + 60, cy + 110], [cx, cy + 130], [cx - 30, cy + 120], [cx + 30, cy + 120], [cx, cy - 150]];
  dots.forEach(([x, y], i) => { g.fillStyle = (i + k) % 3 === 0 ? "#ffffff" : "#ff7ad9"; g.beginPath(); g.arc(x, y, 11, 0, 6.283); g.fill(); });
  // scan band
  const sy = 120 + ((k * 90) % 600);
  const gr = g.createLinearGradient(0, sy - 40, 0, sy + 40); gr.addColorStop(0, "rgba(127,246,255,0)"); gr.addColorStop(0.5, "rgba(127,246,255,0.55)"); gr.addColorStop(1, "rgba(127,246,255,0)");
  g.fillStyle = gr; g.fillRect(0, sy - 40, 512, 80);
  // corner brackets
  g.strokeStyle = "#ffffff"; g.lineWidth = 8;
  for (const [x, y, dx, dy] of [[40, 70, 1, 1], [472, 70, -1, 1], [40, 760, 1, -1], [472, 760, -1, -1]]) { g.beginPath(); g.moveTo(x, y + dy * 60); g.lineTo(x, y); g.lineTo(x + dx * 60, y); g.stroke(); }
});
