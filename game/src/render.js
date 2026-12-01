// All canvas drawing: night sky, glowing sprites, the player skiff and
// particles. No images are loaded; every sprite is drawn in code.

import { WORLD } from "./entities.js";
import { mulberry32, range } from "./random.js";

const STARS = (() => {
  const rng = mulberry32(20261201);
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({
      x: range(rng, 0, WORLD.w),
      y: range(rng, 0, 520),
      r: range(rng, 0.5, 1.8),
      tw: range(rng, 0.5, 2.4),
      ph: range(rng, 0, Math.PI * 2),
    });
  }
  return stars;
})();

function glowCircle(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function drawSky(ctx, time, storm) {
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD.h);
  sky.addColorStop(0, "#070818");
  sky.addColorStop(0.55, "#0d1030");
  sky.addColorStop(1, "#1a1240");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD.w, WORLD.h);

  // Stars.
  for (const s of STARS) {
    const a = 0.35 + 0.4 * Math.abs(Math.sin(time * s.tw + s.ph));
    ctx.globalAlpha = a;
    ctx.fillStyle = "#dfe4ff";
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Moon.
  glowCircle(ctx, 1130, 92, 90, "rgba(240, 236, 200, 0.35)", 1);
  ctx.fillStyle = "#f4efcf";
  ctx.beginPath();
  ctx.arc(1130, 92, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(200, 195, 160, 0.5)";
  ctx.beginPath();
  ctx.arc(1120, 84, 7, 0, Math.PI * 2);
  ctx.arc(1140, 100, 5, 0, Math.PI * 2);
  ctx.fill();

  // Distant ridge.
  ctx.fillStyle = "#0a0a22";
  ctx.beginPath();
  ctx.moveTo(0, 720);
  ctx.lineTo(0, 648);
  ctx.quadraticCurveTo(220, 600, 430, 646);
  ctx.quadraticCurveTo(640, 686, 860, 640);
  ctx.quadraticCurveTo(1080, 600, 1280, 652);
  ctx.lineTo(1280, 720);
  ctx.closePath();
  ctx.fill();

  if (storm) {
    ctx.fillStyle = "rgba(255, 120, 40, 0.05)";
    ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  }
}

export function drawEmber(ctx, e, time) {
  const flicker = 0.75 + 0.25 * Math.sin(time * 6 * e.flicker + e.phase);
  const glowR = e.r * (e.big ? 4.2 : 3.4) * flicker;
  glowCircle(ctx, e.x, e.y, glowR, "rgba(255, 166, 48, 0.55)", 1);
  ctx.fillStyle = "#ffd27a";
  ctx.beginPath();
  ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff3c4";
  ctx.beginPath();
  ctx.arc(e.x - e.r * 0.25, e.y - e.r * 0.25, e.r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  if (e.big) {
    ctx.strokeStyle = "rgba(255, 210, 122, 0.9)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r + 5 + Math.sin(time * 4) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawMoth(ctx, m) {
  const flap = Math.sin(m.flap);
  glowCircle(ctx, m.x, m.y, 44, "rgba(45, 226, 200, 0.28)", 1);
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(Math.atan2(m.vy, m.vx) + Math.PI / 2);
  // Wings.
  ctx.fillStyle = "rgba(94, 234, 212, 0.9)";
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * (0.35 + flap * 0.55));
    ctx.beginPath();
    ctx.ellipse(side * 11, -4, 11, 17, side * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = "#0f766e";
  ctx.beginPath();
  ctx.ellipse(0, 2, 5, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eyes.
  ctx.fillStyle = "#ff5d73";
  ctx.beginPath();
  ctx.arc(-3, -8, 2.2, 0, Math.PI * 2);
  ctx.arc(3, -8, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawCinder(ctx, c) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(c.angle);
  glowCircle(ctx, 0, 0, 26, "rgba(255, 70, 40, 0.35)", 1);
  ctx.fillStyle = "#3d0c0c";
  ctx.beginPath();
  ctx.moveTo(0, -c.r - 2);
  ctx.lineTo(c.r, 0);
  ctx.lineTo(0, c.r + 2);
  ctx.lineTo(-c.r, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ff6b35";
  ctx.beginPath();
  ctx.arc(0, 0, c.r * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawShieldPickup(ctx, s, time) {
  const pulse = 1 + Math.sin(time * 5 + s.phase) * 0.12;
  glowCircle(ctx, s.x, s.y, 46 * pulse, "rgba(125, 249, 255, 0.5)", 1);
  ctx.strokeStyle = "#a5f3fc";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(s.x, s.y, 16 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(165, 243, 252, 0.5)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(s.x, s.y, 22 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#ecfeff";
  ctx.font = "bold 15px Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("S", s.x, s.y + 1);
}

export function drawPlayer(ctx, p, time) {
  // Dash trail.
  for (let i = p.trail.length - 1; i >= 0; i -= 1) {
    const t = p.trail[i];
    const a = Math.max(0, 0.5 - t.age * 1.6);
    if (a <= 0) continue;
    ctx.globalAlpha = a;
    ctx.fillStyle = "#7df9ff";
    ctx.beginPath();
    ctx.arc(t.x, t.y, 10 * (1 - t.age * 2.4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const blink = p.invuln > 0 && Math.floor(time * 18) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle + Math.PI / 2);
  if (blink) ctx.globalAlpha = 0.35;

  glowCircle(ctx, 0, 0, 54, "rgba(255, 190, 80, 0.5)", 1);

  // Skiff hull: a sleek leaf shape.
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.quadraticCurveTo(13, -6, 11, 10);
  ctx.quadraticCurveTo(6, 18, 0, 16);
  ctx.quadraticCurveTo(-6, 18, -11, 10);
  ctx.quadraticCurveTo(-13, -6, 0, -22);
  ctx.fill();
  ctx.fillStyle = "#78350f";
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.quadraticCurveTo(7, -4, 6, 10);
  ctx.lineTo(-6, 10);
  ctx.quadraticCurveTo(-7, -4, 0, -22);
  ctx.fill();

  // Firefly lamp.
  const lamp = 0.8 + 0.2 * Math.sin(time * 7);
  ctx.fillStyle = `rgba(255, 240, 160, ${lamp})`;
  ctx.beginPath();
  ctx.arc(0, -4, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fffbe6";
  ctx.beginPath();
  ctx.arc(0, -4, 3, 0, Math.PI * 2);
  ctx.fill();

  // Wing fins.
  ctx.fillStyle = "rgba(125, 249, 255, 0.85)";
  ctx.beginPath();
  ctx.moveTo(-11, 6);
  ctx.lineTo(-22, 14);
  ctx.lineTo(-11, 12);
  ctx.closePath();
  ctx.moveTo(11, 6);
  ctx.lineTo(22, 14);
  ctx.lineTo(11, 12);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  // Shield ring.
  if (p.shield) {
    const pulse = 1 + Math.sin(time * 4) * 0.08;
    ctx.strokeStyle = "rgba(125, 249, 255, 0.95)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 30 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(125, 249, 255, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 36 * pulse, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Dash cooldown pip under the skiff.
  if (p.dashCd > 0) {
    const frac = 1 - p.dashCd / 1.2;
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(p.x - 16, p.y + 30, 32, 4);
    ctx.fillStyle = "#7df9ff";
    ctx.fillRect(p.x - 16, p.y + 30, 32 * frac, 4);
  }
}

export function drawParticles(ctx, particles) {
  for (const pt of particles) {
    const a = Math.max(0, 1 - pt.age / pt.life);
    ctx.globalAlpha = a;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r * (1 - pt.age / pt.life * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawWorld(ctx, state) {
  drawSky(ctx, state.time, state.storm);
  for (const e of state.embers) drawEmber(ctx, e, state.time);
  for (const s of state.pickups) drawShieldPickup(ctx, s, state.time);
  for (const c of state.cinders) drawCinder(ctx, c);
  for (const m of state.moths) drawMoth(ctx, m);
  drawParticles(ctx, state.particles);
  if (state.mode !== "over") drawPlayer(ctx, state.player, state.time);
}
