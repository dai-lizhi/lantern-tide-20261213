// All art is drawn from primitives on a 2D canvas: sky, sea, pier, angler,
// rod and line, and fourteen species of fish built from body/fin/pattern data.
import { clamp, lerp } from "./rng.js";

export const VIEW = { w: 880, h: 800, horizon: 322, pierX: 168, pierY: 402 };

function gradient(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

export function drawSky(ctx, water, t, dayT) {
  const { w, horizon } = VIEW;
  ctx.fillStyle = gradient(ctx, 0, 0, 0, horizon, [
    [0, water.sky[0]], [0.55, water.sky[1]], [1, water.sky[2]],
  ]);
  ctx.fillRect(0, 0, w, horizon + 2);
  // Sun (or paper moon on the reef) drifts across the day.
  const sunX = lerp(120, w - 150, dayT);
  const sunY = horizon - 150 + Math.sin(dayT * Math.PI) * -70 + dayT * 55;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, water.sun + "cc");
  glow.addColorStop(0.35, water.sun + "44");
  glow.addColorStop(1, water.sun + "00");
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fillStyle = water.sun;
  ctx.fill();
  if (water.id === "reef") { // crescent shadow
    ctx.beginPath();
    ctx.arc(sunX + 16, sunY - 8, 30, 0, Math.PI * 2);
    ctx.fillStyle = water.sky[1];
    ctx.fill();
  }
  // Far headlands, two silhouettes.
  ctx.fillStyle = "rgba(24,44,66,0.35)";
  ctx.beginPath();
  ctx.moveTo(0, horizon);
  ctx.quadraticCurveTo(180, horizon - 92, 390, horizon - 34);
  ctx.quadraticCurveTo(560, horizon - 8, 700, horizon);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(16,34,54,0.5)";
  ctx.beginPath();
  ctx.moveTo(520, horizon);
  ctx.quadraticCurveTo(700, horizon - 118, 880, horizon - 40);
  ctx.lineTo(880, horizon);
  ctx.closePath(); ctx.fill();
  // A small lighthouse on the far point, lantern lit.
  const lx = 792, ly = horizon - 66;
  ctx.fillStyle = "#22384e";
  ctx.fillRect(lx - 7, ly, 14, 66);
  ctx.fillStyle = "#e8e2d2";
  ctx.fillRect(lx - 7, ly + 16, 14, 9);
  ctx.fillRect(lx - 7, ly + 38, 14, 9);
  const flicker = 0.75 + Math.sin(t * 2.3) * 0.25;
  const lamp = ctx.createRadialGradient(lx, ly - 4, 1, lx, ly - 4, 42);
  lamp.addColorStop(0, `rgba(255,214,130,${0.9 * flicker})`);
  lamp.addColorStop(1, "rgba(255,214,130,0)");
  ctx.fillStyle = lamp;
  ctx.fillRect(lx - 44, ly - 48, 88, 88);
  ctx.fillStyle = "#ffd682";
  ctx.beginPath(); ctx.arc(lx, ly - 4, 5, 0, Math.PI * 2); ctx.fill();
  // Clouds: slow rounded banks.
  ctx.fillStyle = "rgba(255,250,238,0.75)";
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 230 + t * (4 + i)) % (w + 260)) - 130;
    const cy = 52 + i * 34 + Math.sin(t * 0.2 + i) * 4;
    const s = 0.8 + (i % 3) * 0.35;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 38 * s, cy + 6, 40 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 42 * s, cy + 5, 44 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Gulls.
  ctx.strokeStyle = "rgba(30,48,66,0.8)";
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    const gx = ((i * 260 + t * 22) % (w + 160)) - 80;
    const gy = 84 + i * 30 + Math.sin(t * 1.7 + i * 2) * 7;
    const flap = Math.sin(t * 7 + i * 1.8) * 6;
    ctx.beginPath();
    ctx.moveTo(gx - 13, gy + flap);
    ctx.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 5, gx + 13, gy + flap);
    ctx.stroke();
  }
}

export function drawSea(ctx, water, t, dayT) {
  const { w, h, horizon } = VIEW;
  ctx.fillStyle = gradient(ctx, 0, horizon, 0, h, [
    [0, water.sea[0]], [0.4, water.sea[1]], [1, water.sea[2]],
  ]);
  ctx.fillRect(0, horizon, w, h - horizon);
  // Sun glitter path.
  const sunX = lerp(120, w - 150, dayT);
  for (let i = 0; i < 46; i++) {
    const y = horizon + 8 + i * 10;
    const spread = 16 + i * 2.6;
    const wob = Math.sin(t * 2.2 + i * 1.7) * spread * 0.5;
    const len = 14 + ((i * 37) % 40);
    ctx.strokeStyle = `rgba(255,224,160,${0.34 - i * 0.005})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(sunX + wob - len / 2, y);
    ctx.lineTo(sunX + wob + len / 2, y);
    ctx.stroke();
  }
  // Rolling wave lines, nearer = longer and paler.
  for (let row = 0; row < 9; row++) {
    const y = horizon + 26 + row * 52;
    const amp = 2 + row * 0.7;
    ctx.strokeStyle = `rgba(220,242,248,${0.10 + row * 0.02})`;
    ctx.lineWidth = 1.6 + row * 0.25;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 16) {
      const yy = y + Math.sin(x * 0.018 + t * (0.9 + row * 0.12) + row * 2) * amp;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Depth shading bands so shallow/mid/deep casts read at a glance.
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  ctx.fillRect(0, horizon, w, 92);
  ctx.fillStyle = "rgba(0,10,30,0.16)";
  ctx.fillRect(0, h - 150, w, 150);
}

export function drawKelpAndRocks(ctx, water, t) {
  const { w, h, horizon } = VIEW;
  if (water.id === "kelp") {
    for (let i = 0; i < 16; i++) {
      const x = 300 + i * 38 + Math.sin(i * 7) * 12;
      const top = horizon + 120 + (i % 4) * 60;
      ctx.strokeStyle = "rgba(38,120,84,0.75)";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.quadraticCurveTo(x + Math.sin(t * 0.8 + i) * 16, (top + h) / 2, x + Math.sin(t * 0.8 + i + 1) * 22, top);
      ctx.stroke();
      ctx.fillStyle = "rgba(70,160,105,0.8)";
      for (let j = 0; j < 3; j++) {
        const ly = top + 40 + j * 90;
        ctx.beginPath();
        ctx.ellipse(x + Math.sin(t + i + j) * 10, ly, 16, 6, 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  if (water.id === "reef") {
    // Coral heads and anemone dots on the reef floor.
    for (let i = 0; i < 9; i++) {
      const x = 260 + i * 76;
      ctx.fillStyle = i % 2 ? "rgba(214,120,140,0.85)" : "rgba(240,160,110,0.85)";
      ctx.beginPath();
      ctx.ellipse(x, h - 16, 34, 20, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "rgba(255,230,200,0.9)";
      for (let j = 0; j < 6; j++) {
        ctx.beginPath();
        ctx.arc(x - 22 + j * 9, h - 26 - Math.sin(t * 2 + i + j) * 2, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Foreground rocks at the pier foot.
  ctx.fillStyle = "#33465c";
  for (const [x, y, rx, ry] of [[40, 760, 90, 44], [150, 786, 110, 40], [838, 782, 96, 36]]) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  for (const [x, y, rx, ry] of [[28, 744, 52, 18], [812, 768, 46, 14]]) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, -0.2, 0, Math.PI * 2); ctx.fill();
  }
  void w;
}

export function drawPier(ctx, t) {
  const { pierY } = VIEW;
  // Posts going into the water.
  ctx.fillStyle = "#4c3a28";
  for (const x of [26, 96, 166, 226]) ctx.fillRect(x, pierY, 13, 190);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  for (const x of [26, 96, 166, 226]) {
    ctx.beginPath();
    ctx.ellipse(x + 6, pierY + 96 + Math.sin(t * 1.6 + x) * 2, 20, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Deck planks.
  ctx.fillStyle = "#7a5a38";
  ctx.fillRect(0, pierY - 12, 252, 14);
  ctx.fillStyle = "#8f6c42";
  for (let x = 2; x < 248; x += 26) ctx.fillRect(x, pierY - 12, 22, 5);
  ctx.fillStyle = "#5d4326";
  ctx.fillRect(0, pierY + 2, 252, 4);
  // Bucket, tackle box and a paper lantern on a post.
  ctx.fillStyle = "#b8573f";
  ctx.beginPath();
  ctx.moveTo(30, pierY - 34); ctx.lineTo(58, pierY - 34); ctx.lineTo(54, pierY - 12); ctx.lineTo(34, pierY - 12);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#8a4030"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(44, pierY - 36, 13, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = "#2e6b6b";
  ctx.fillRect(66, pierY - 30, 40, 18);
  ctx.fillStyle = "#245656";
  ctx.fillRect(66, pierY - 30, 40, 6);
  ctx.fillStyle = "#e8c96a";
  ctx.fillRect(82, pierY - 25, 8, 6);
  const sway = Math.sin(t * 1.3) * 3;
  ctx.strokeStyle = "#4c3a28"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(14, pierY - 12); ctx.lineTo(14, pierY - 118); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, pierY - 118); ctx.lineTo(46, pierY - 112); ctx.stroke();
  const lanternGlow = ctx.createRadialGradient(46 + sway, pierY - 88, 2, 46 + sway, pierY - 88, 52);
  lanternGlow.addColorStop(0, "rgba(255,196,96,0.85)");
  lanternGlow.addColorStop(1, "rgba(255,196,96,0)");
  ctx.fillStyle = lanternGlow;
  ctx.fillRect(46 + sway - 54, pierY - 142, 108, 108);
  ctx.fillStyle = "#f6c96b";
  ctx.beginPath(); ctx.ellipse(46 + sway, pierY - 88, 13, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(160,90,30,0.7)"; ctx.lineWidth = 1.6;
  for (const dy of [-9, 0, 9]) {
    ctx.beginPath(); ctx.ellipse(46 + sway, pierY - 88 + dy, 13, 4.5, 0, 0, Math.PI); ctx.stroke();
  }
}

// The angler: a small, determined figure in a yellow raincoat. `pose` bends the
// arms and rod: idle, charging (rod back), reeling (rod up, leaning back).
export function drawAngler(ctx, t, pose, bend) {
  const x = VIEW.pierX - 38, feetY = VIEW.pierY - 12;
  const lean = pose === "reeling" ? -7 : pose === "charging" ? -4 : Math.sin(t * 1.4) * 1.2;
  const hipY = feetY - 46, shoulderY = feetY - 88;
  ctx.lineCap = "round";
  // Legs and boots.
  ctx.strokeStyle = "#33506b"; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(x, hipY); ctx.lineTo(x - 9, feetY - 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, hipY); ctx.lineTo(x + 13, feetY - 6); ctx.stroke();
  ctx.fillStyle = "#26313d";
  ctx.fillRect(x - 19, feetY - 8, 20, 8);
  ctx.fillRect(x + 6, feetY - 8, 21, 8);
  // Raincoat body.
  ctx.fillStyle = "#f2b63c";
  ctx.beginPath();
  ctx.moveTo(x - 17 + lean * 0.4, hipY + 8);
  ctx.quadraticCurveTo(x - 19 + lean, shoulderY + 14, x - 8 + lean, shoulderY - 2);
  ctx.lineTo(x + 13 + lean, shoulderY - 2);
  ctx.quadraticCurveTo(x + 20 + lean * 0.4, hipY - 6, x + 17 + lean * 0.4, hipY + 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(190,120,20,0.55)";
  ctx.fillRect(x - 2 + lean * 0.7, shoulderY, 4, hipY - shoulderY + 6);
  // Head, hair bun and sou'wester hat.
  const headX = x + 3 + lean, headY = shoulderY - 17;
  ctx.fillStyle = "#f0c39a";
  ctx.beginPath(); ctx.arc(headX, headY, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#5a3a26";
  ctx.beginPath(); ctx.arc(headX - 11, headY - 9, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e09a2b";
  ctx.beginPath(); ctx.ellipse(headX + 1, headY - 8, 19, 6, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(headX, headY - 10, 11, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#33302a";
  ctx.beginPath(); ctx.arc(headX + 8, headY + 1, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(120,60,40,0.8)"; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(headX + 7, headY + 5, 4, 0.15 * Math.PI, 0.75 * Math.PI); ctx.stroke();
  // Arms to the rod grip.
  const grip = rodGrip(pose, lean);
  ctx.strokeStyle = "#e8a832"; ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(x + 9 + lean, shoulderY + 8);
  ctx.quadraticCurveTo(x + 26 + lean, shoulderY + 24, grip.x, grip.y);
  ctx.stroke();
  ctx.strokeStyle = "#d99a2c";
  ctx.beginPath();
  ctx.moveTo(x + 5 + lean, shoulderY + 12);
  ctx.quadraticCurveTo(x + 20 + lean, shoulderY + 34, grip.x - 8, grip.y + 9);
  ctx.stroke();
  ctx.fillStyle = "#f0c39a";
  ctx.beginPath(); ctx.arc(grip.x, grip.y, 5.5, 0, Math.PI * 2); ctx.fill();
  // Rod: a tapered curve whose tip bends toward the fish under load.
  const tip = rodTip(pose, bend, lean);
  const mid = {
    x: lerp(grip.x, tip.x, 0.55),
    y: lerp(grip.y, tip.y, 0.55) + bend * 26,
  };
  ctx.strokeStyle = "#6b4a2a"; ctx.lineWidth = 4.6;
  ctx.beginPath(); ctx.moveTo(grip.x - 14, grip.y + 12); ctx.lineTo(grip.x, grip.y); ctx.stroke();
  ctx.strokeStyle = "#8a6238"; ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(grip.x, grip.y);
  ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y);
  ctx.stroke();
  // Reel drum.
  ctx.fillStyle = "#3c4c5c";
  ctx.beginPath(); ctx.arc(grip.x - 2, grip.y + 11, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#c9d6de";
  ctx.beginPath(); ctx.arc(grip.x - 2, grip.y + 11, 3, 0, Math.PI * 2); ctx.fill();
  return tip;
}

export function rodGrip(pose, lean = 0) {
  const x = VIEW.pierX - 38;
  if (pose === "charging") return { x: x + 30 + lean, y: VIEW.pierY - 96 };
  if (pose === "reeling") return { x: x + 34 + lean, y: VIEW.pierY - 92 };
  return { x: x + 36, y: VIEW.pierY - 82 };
}

export function rodTip(pose, bend = 0, lean = 0) {
  const grip = rodGrip(pose, lean);
  if (pose === "charging") return { x: grip.x - 66, y: grip.y - 118 };
  if (pose === "reeling") return { x: grip.x + 118, y: grip.y - 132 + bend * 44 };
  return { x: grip.x + 128, y: grip.y - 104 + bend * 30 };
}

// One fish, drawn nose-right around (0,0), `len` pixels long. Patterns and the
// glow come from the species record; `shadow` renders an underwater silhouette.
export function drawFish(ctx, species, len, t, { shadow = false, flip = false, mouthOpen = 0 } = {}) {
  const hgt = len * (species.id === "glass" ? 0.62 : species.id === "ember" ? 0.2 : 0.34);
  ctx.save();
  if (flip) ctx.scale(-1, 1);
  const wag = Math.sin(t * 9) * len * 0.045;
  const body = shadow ? "rgba(10,34,52,0.55)" : species.body;
  const fin = shadow ? "rgba(10,34,52,0.45)" : species.fin;
  if (!shadow && species.pattern === "glow") {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, len * 0.85);
    glow.addColorStop(0, species.fin + "55");
    glow.addColorStop(1, species.fin + "00");
    ctx.fillStyle = glow;
    ctx.fillRect(-len, -len * 0.7, len * 2, len * 1.4);
  }
  // Tail fin.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.62, -hgt * 0.85 + wag, -len * 0.66, -hgt * 0.9 + wag);
  ctx.quadraticCurveTo(-len * 0.55, 0, -len * 0.66, hgt * 0.9 + wag);
  ctx.quadraticCurveTo(-len * 0.62, hgt * 0.85 + wag, -len * 0.42, 0);
  ctx.closePath(); ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -hgt * 0.95, len * 0.2, -hgt * 0.4);
  ctx.quadraticCurveTo(0, -hgt * 0.3, -len * 0.18, -hgt * 0.42);
  ctx.closePath(); ctx.fill();
  // Body.
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, shadow ? body : species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.28, -hgt * 0.55, -len * 0.1, -hgt * 0.5);
  ctx.quadraticCurveTo(-len * 0.42, -hgt * 0.34, -len * 0.46, 0);
  ctx.quadraticCurveTo(-len * 0.42, hgt * 0.34, -len * 0.1, hgt * 0.5);
  ctx.quadraticCurveTo(len * 0.28, hgt * 0.55, len * 0.5, 0);
  ctx.closePath(); ctx.fill();
  if (!shadow) {
    ctx.save();
    ctx.clip();
    if (species.pattern === "stripes") {
      ctx.fillStyle = species.fin + "88";
      for (let i = 0; i < 4; i++) {
        const x = len * (0.22 - i * 0.17);
        ctx.beginPath();
        ctx.ellipse(x, 0, len * 0.045, hgt * 0.55, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (species.pattern === "spots") {
      ctx.fillStyle = species.fin + "aa";
      for (let i = 0; i < 14; i++) {
        const x = len * (0.3 - (i % 5) * 0.16) + Math.sin(i * 12.9) * 4;
        const y = Math.cos(i * 7.7) * hgt * 0.3;
        ctx.beginPath(); ctx.arc(x, y, len * 0.028, 0, Math.PI * 2); ctx.fill();
      }
    } else if (species.pattern === "scales") {
      ctx.strokeStyle = species.fin + "77";
      ctx.lineWidth = 1.6;
      for (let r = 0; r < 3; r++) {
        for (let i = 0; i < 6; i++) {
          ctx.beginPath();
          ctx.arc(len * (0.26 - i * 0.13), -hgt * 0.26 + r * hgt * 0.26, len * 0.07, 0.15 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();
        }
      }
    } else if (species.pattern === "patches") {
      ctx.fillStyle = species.fin + "cc";
      for (const [px, py, pr] of [[0.18, -0.16, 0.16], [-0.16, 0.14, 0.13], [0.34, 0.18, 0.09]]) {
        ctx.beginPath();
        ctx.ellipse(len * px, hgt * py, len * pr, hgt * pr * 1.5, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (species.pattern === "glow") {
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < 7; i++) {
        const x = len * (0.3 - i * 0.11);
        ctx.globalAlpha = 0.55 + Math.sin(t * 4 + i) * 0.35;
        ctx.beginPath(); ctx.arc(x, Math.sin(i * 2.4) * hgt * 0.18, len * 0.022, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    // Gill curve and pectoral fin.
    ctx.strokeStyle = "rgba(30,40,50,0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(len * 0.3, 0, hgt * 0.42, -0.42 * Math.PI, 0.42 * Math.PI);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(len * 0.14, hgt * 0.14);
    ctx.quadraticCurveTo(len * 0.02, hgt * 0.55 + wag * 0.4, -len * 0.1, hgt * 0.42);
    ctx.quadraticCurveTo(len * 0.02, hgt * 0.2, len * 0.14, hgt * 0.14);
    ctx.closePath(); ctx.fill();
    // Eye and mouth.
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.14, len * 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#1c2733";
    ctx.beginPath(); ctx.arc(len * 0.375, -hgt * 0.14, len * 0.026, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(len * 0.385, -hgt * 0.18, len * 0.01, 0, Math.PI * 2); ctx.fill();
    if (mouthOpen > 0) {
      ctx.fillStyle = "#7a3a3a";
      ctx.beginPath();
      ctx.ellipse(len * 0.48, hgt * 0.06, len * 0.035, hgt * 0.16 * mouthOpen, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = "rgba(30,40,50,0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(len * 0.44, hgt * 0.08, len * 0.045, 0.1 * Math.PI, 0.7 * Math.PI);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawBobber(ctx, x, y, t, bite) {
  const dip = bite ? 7 + Math.sin(t * 26) * 3 : Math.sin(t * 2.4 + x * 0.02) * 2.4;
  ctx.strokeStyle = "rgba(240,248,250,0.85)";
  ctx.lineWidth = 1.8;
  for (const r of [13, 24]) {
    ctx.globalAlpha = bite ? 0.85 : 0.4;
    ctx.beginPath();
    ctx.ellipse(x, y + 3, r + Math.sin(t * 3 + r) * 3, (r + Math.sin(t * 3 + r) * 3) * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#e8e2d2";
  ctx.beginPath(); ctx.arc(x, y + dip, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#d94f3d";
  ctx.beginPath(); ctx.arc(x, y + dip, 7.5, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = "#8a3325"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y + dip - 7); ctx.lineTo(x, y + dip - 17); ctx.stroke();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath(); ctx.arc(x, y + dip - 18, 3.4, 0, Math.PI * 2); ctx.fill();
  return y + dip - 18;
}

export function drawLine(ctx, tip, end, slack, tension) {
  const midX = (tip.x + end.x) / 2;
  const midY = (tip.y + end.y) / 2 + slack;
  ctx.strokeStyle = tension > 0.85 ? "rgba(255,120,90,0.95)" : "rgba(245,250,252,0.92)";
  ctx.lineWidth = tension > 0.85 ? 2.4 : 1.7;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, end.x, end.y);
  ctx.stroke();
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawSplashRing(ctx, x, y, age) {
  for (let i = 0; i < 3; i++) {
    const r = 8 + age * 46 + i * 14;
    ctx.strokeStyle = `rgba(235,248,252,${Math.max(0, 0.75 - age * 0.8 - i * 0.18)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}
