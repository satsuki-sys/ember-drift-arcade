// Entities: the player skiff, embers, ash-moths, cinders, shield pickups
// and particles. Spawning, movement and collisions all live here; the wave
// director in waves.js only decides when to spawn.

import { range, chance, driftVector } from "./random.js";

export const WORLD = { w: 1280, h: 720 };

export const EMBER_VALUE = 10;
export const GRAZE_VALUE = 25;
export const GRAZE_RADIUS = 46;
export const DASH_COOLDOWN = 1.2;
export const DASH_TIME = 0.22;
export const DASH_BOOST_SECONDS = 2;

export function createPlayer() {
  return {
    x: WORLD.w / 2,
    y: 600,
    vx: 0,
    vy: 0,
    r: 16,
    angle: -Math.PI / 2,
    dashCd: 0,
    dashTime: 0,
    dashBoostUntil: 0,
    shield: false,
    invuln: 0,
    trail: [],
  };
}

export function spawnEmber(rng, storm = false) {
  const speed = range(rng, storm ? 95 : 55, storm ? 190 : 130);
  const v = driftVector(rng, speed);
  return {
    kind: "ember",
    x: range(rng, 24, WORLD.w - 24),
    y: range(rng, -60, -8),
    vx: v.x,
    vy: v.y,
    r: range(rng, 8, 13),
    sway: range(rng, 0.6, 2.2),
    phase: range(rng, 0, Math.PI * 2),
    flicker: range(rng, 0.7, 1.3),
    big: chance(rng, 0.12),
  };
}

export function spawnMoth(rng, wave) {
  const side = rng();
  return {
    kind: "moth",
    x: side < 0.5 ? range(rng, 30, 260) : range(rng, WORLD.w - 260, WORLD.w - 30),
    y: range(rng, -40, 120),
    vx: 0,
    vy: range(rng, 40, 70),
    r: 15,
    speed: range(rng, 62, 88) + wave * 4,
    flap: range(rng, 0, Math.PI * 2),
    flapSpeed: range(rng, 9, 14),
    wobble: range(rng, 0.8, 1.8),
    grazed: false,
  };
}

export function spawnCinder(rng) {
  return {
    kind: "cinder",
    x: range(rng, 20, WORLD.w - 20),
    y: range(rng, -30, -6),
    vx: range(rng, -30, 30),
    vy: range(rng, 150, 230),
    r: range(rng, 6, 9),
    spin: range(rng, -4, 4),
    angle: range(rng, 0, Math.PI * 2),
  };
}

export function spawnShieldPickup(rng) {
  return {
    kind: "shield",
    x: range(rng, 60, WORLD.w - 60),
    y: -20,
    vx: 0,
    vy: 46,
    r: 16,
    phase: 0,
  };
}

export function spawnParticles(list, x, y, color, count, speed = 160) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.9);
    list.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.45 + Math.random() * 0.4,
      age: 0,
      r: 2 + Math.random() * 3.5,
      color,
    });
  }
}

function updatePlayer(state, dt, input, audio) {
  const p = state.player;
  const axis = input.axis();
  const accel = 2400;

  // Keyboard adds velocity; the mouse sets a target the skiff steers toward.
  p.vx += axis.x * accel * dt;
  p.vy += axis.y * accel * dt;
  if (input.mouse.active && (axis.x === 0 && axis.y === 0)) {
    const dx = input.mouse.x - p.x;
    const dy = input.mouse.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 6) {
      const pull = Math.min(1, dist / 140) * 1500;
      p.vx += (dx / dist) * pull * dt;
      p.vy += (dy / dist) * pull * dt;
    }
  }

  // Dash: a short burst in the current heading, brief invulnerability,
  // and a 2s window where every ember is worth double.
  if (input.consumeDash() && p.dashCd <= 0) {
    let dx = p.vx;
    let dy = p.vy;
    const len = Math.hypot(dx, dy);
    if (len < 40) {
      dx = 0;
      dy = -1;
    } else {
      dx /= len;
      dy /= len;
    }
    p.vx = dx * 980;
    p.vy = dy * 980;
    p.dashTime = DASH_TIME;
    p.dashCd = DASH_COOLDOWN;
    p.dashBoostUntil = state.time + DASH_BOOST_SECONDS;
    p.invuln = Math.max(p.invuln, 0.3);
    audio.dashWhoosh();
    spawnParticles(state.particles, p.x, p.y, "#7df9ff", 14, 260);
  }

  p.dashCd = Math.max(0, p.dashCd - dt);
  p.dashTime = Math.max(0, p.dashTime - dt);
  p.invuln = Math.max(0, p.invuln - dt);

  // Drag + speed cap, then integrate and clamp to the sky.
  p.vx *= Math.pow(0.12, dt);
  p.vy *= Math.pow(0.12, dt);
  const speed = Math.hypot(p.vx, p.vy);
  const cap = p.dashTime > 0 ? 1000 : 560;
  if (speed > cap) {
    p.vx = (p.vx / speed) * cap;
    p.vy = (p.vy / speed) * cap;
  }
  p.x = Math.max(24, Math.min(WORLD.w - 24, p.x + p.vx * dt));
  p.y = Math.max(70, Math.min(WORLD.h - 24, p.y + p.vy * dt));
  if (speed > 30) p.angle = Math.atan2(p.vy, p.vx);

  p.trail.unshift({ x: p.x, y: p.y, age: 0 });
  if (p.trail.length > 14) p.trail.pop();
  for (const t of p.trail) t.age += dt;
  p.trail = p.trail.filter((t) => t.age < 0.28);
}

function updateEmbers(state, dt, events) {
  const p = state.player;
  const now = state.time;
  for (let i = state.embers.length - 1; i >= 0; i -= 1) {
    const e = state.embers[i];
    e.phase += dt * e.sway;
    e.x += (e.vx + Math.sin(e.phase) * 26) * dt;
    e.y += e.vy * dt;
    if (e.y > WORLD.h + 24 || e.x < -30 || e.x > WORLD.w + 30) {
      state.embers.splice(i, 1);
      continue;
    }
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < p.r + e.r + 6) {
      state.embers.splice(i, 1);
      events.onCatch(e, now);
    }
  }
}

function updateMoths(state, dt, events) {
  const p = state.player;
  for (let i = state.moths.length - 1; i >= 0; i -= 1) {
    const m = state.moths[i];
    m.flap += dt * m.flapSpeed;
    const dx = p.x - m.x;
    const dy = p.y - m.y;
    const dist = Math.hypot(dx, dy) || 1;
    const steer = 0.9 + Math.sin(state.time * m.wobble + m.flap * 0.3) * 0.35;
    m.vx = (dx / dist) * m.speed * steer;
    m.vy = (dy / dist) * m.speed * steer + 26;
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    if (m.y > WORLD.h + 40 || m.x < -50 || m.x > WORLD.w + 50) {
      state.moths.splice(i, 1);
      continue;
    }
    if (dist < p.r + m.r) {
      state.moths.splice(i, 1);
      events.onMothHit(m);
    } else if (!m.grazed && dist < p.r + GRAZE_RADIUS) {
      m.grazed = true;
      events.onGraze(m);
    }
  }
}

function updateCinders(state, dt, events) {
  const p = state.player;
  for (let i = state.cinders.length - 1; i >= 0; i -= 1) {
    const c = state.cinders[i];
    c.angle += c.spin * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    if (c.y > WORLD.h + 24) {
      state.cinders.splice(i, 1);
      continue;
    }
    if (Math.hypot(c.x - p.x, c.y - p.y) < p.r + c.r) {
      state.cinders.splice(i, 1);
      events.onCinderHit(c);
    }
  }
}

function updatePickups(state, dt, events) {
  const p = state.player;
  for (let i = state.pickups.length - 1; i >= 0; i -= 1) {
    const s = state.pickups[i];
    s.phase += dt * 3;
    s.y += s.vy * dt;
    if (s.y > WORLD.h + 30) {
      state.pickups.splice(i, 1);
      continue;
    }
    if (Math.hypot(s.x - p.x, s.y - p.y) < p.r + s.r + 4) {
      state.pickups.splice(i, 1);
      events.onShield(s);
    }
  }
}

function updateParticles(state, dt) {
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const pt = state.particles[i];
    pt.age += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= Math.pow(0.2, dt);
    pt.vy *= Math.pow(0.2, dt);
    if (pt.age >= pt.life) state.particles.splice(i, 1);
  }
}

// One fixed update step for every entity. `events` carries the scoring and
// damage callbacks owned by main.js.
export function updateEntities(state, dt, input, audio, events) {
  updatePlayer(state, dt, input, audio);
  updateEmbers(state, dt, events);
  updateMoths(state, dt, events);
  updateCinders(state, dt, events);
  updatePickups(state, dt, events);
  updateParticles(state, dt);
}
