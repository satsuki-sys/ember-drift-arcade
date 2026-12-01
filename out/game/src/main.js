// Ember Drift — boot, game loop and state machine. Wires input, audio,
// entities, waves, rendering and HUD together; scoring lives here.

import { createInput } from "./input.js";
import { createAudio } from "./audio.js";
import {
  WORLD,
  EMBER_VALUE,
  GRAZE_VALUE,
  createPlayer,
  spawnEmber,
  spawnParticles,
} from "./entities.js";
import { updateEntities } from "./entities.js";
import { createDirector, updateWaves, isStormWave } from "./waves.js";
import { drawWorld } from "./render.js";
import { drawHUD, drawTitle, drawPause, drawGameOver, comboMultiplier } from "./hud.js";
import { applyShot } from "./shots.js";
import { mulberry32 } from "./random.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(window.location.search);
const shotName = params.get("shot");
const seed = Number(params.get("seed") || "20261201");

function loadBest() {
  try {
    return Number(window.localStorage.getItem("ember-drift-best") || "0") || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem("ember-drift-best", String(value));
  } catch {
    // Storage unavailable (private mode, file://); best score just won't persist.
  }
}

function freshState() {
  return {
    mode: "title",
    time: 0,
    score: 0,
    lives: 3,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    best: loadBest(),
    storm: false,
    banner: null,
    slowmo: 0,
    player: createPlayer(),
    embers: [],
    moths: [],
    cinders: [],
    particles: [],
    pickups: [],
    director: createDirector(),
    rng: mulberry32(seed),
    flash: 0,
    staged: null,
  };
}

const state = freshState();

// Debug handle for headless play-tests (read-only inspection from the console).
window.__emberDrift = state;

function startGame() {
  const best = state.best;
  const keep = freshState();
  keep.best = best;
  Object.assign(state, keep);
  state.mode = "playing";
  state.banner = { text: "WAVE 1", sub: "CATCH EMBERS · DODGE MOTHS", t: 0, dur: 2.2 };
  audio.ensure();
  audio.startMusic();
}

function endGame() {
  state.mode = "over";
  state.storm = false;
  if (state.score > state.best) {
    state.best = state.score;
    saveBest(state.best);
  }
  audio.stopMusic();
  audio.gameOver();
  spawnParticles(state.particles, state.player.x, state.player.y, "#ff5d73", 40, 320);
  spawnParticles(state.particles, state.player.x, state.player.y, "#ffd27a", 24, 220);
}

function onCatch(ember, now) {
  const mult = comboMultiplier(state.combo);
  const dashBoost = now < state.player.dashBoostUntil ? 2 : 1;
  const value = EMBER_VALUE * mult * dashBoost * (ember.big ? 3 : 1);
  state.score += value;
  state.combo += 1;
  state.comboTimer = 2.5;
  audio.catchChime(state.combo);
  spawnParticles(state.particles, ember.x, ember.y, "#ffd27a", ember.big ? 16 : 8, 180);
}

function onGraze(moth) {
  const value = GRAZE_VALUE * comboMultiplier(state.combo);
  state.score += value;
  state.slowmo = 0.35;
  state.flash = 0.25;
  audio.grazeTick();
  spawnParticles(state.particles, moth.x, moth.y, "#7df9ff", 10, 140);
}

function loseLife(sourceX, sourceY) {
  // Staged screenshot scenes never cost a life: the scene must hold still
  // for the camera.
  if (state.staged || state.player.invuln > 0 || state.mode !== "playing") return;
  if (state.player.shield) {
    state.player.shield = false;
    state.player.invuln = 1.6;
    audio.hitThud();
    spawnParticles(state.particles, sourceX, sourceY, "#7df9ff", 22, 260);
    state.banner = { text: "SHIELD DOWN", sub: "ONE HIT ABSORBED", t: 0, dur: 1.4 };
    return;
  }
  state.lives -= 1;
  state.combo = 0;
  state.comboTimer = 0;
  state.player.invuln = 1.8;
  state.flash = 0.4;
  audio.hitThud();
  spawnParticles(state.particles, sourceX, sourceY, "#ff5d73", 26, 280);
  if (state.lives <= 0) endGame();
}

const events = {
  onCatch,
  onGraze,
  onMothHit(moth) {
    loseLife(moth.x, moth.y);
  },
  onCinderHit(cinder) {
    loseLife(cinder.x, cinder.y);
  },
  onShield() {
    state.player.shield = true;
    audio.shieldPickup();
    state.banner = { text: "SHIELD UP", sub: "ONE HIT ABSORBED", t: 0, dur: 1.4 };
  },
};

function updateTitleEmbers(dt) {
  for (let i = state.embers.length - 1; i >= 0; i -= 1) {
    const e = state.embers[i];
    e.phase += dt * e.sway;
    e.x += (e.vx + Math.sin(e.phase) * 26) * dt;
    e.y += e.vy * dt;
    if (e.y > WORLD.h + 24) state.embers.splice(i, 1);
  }
  if (state.embers.length < 12) {
    const e = spawnEmber(state.rng, false);
    e.y = -10;
    state.embers.push(e);
  }
}

function update(dt) {
  state.time += dt;
  if (state.banner) state.banner.t += dt;
  state.flash = Math.max(0, state.flash - dt);

  if (state.mode === "title") {
    updateTitleEmbers(dt);
    return;
  }

  if (state.mode === "over") {
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.age += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.age >= pt.life) state.particles.splice(i, 1);
    }
    return;
  }

  if (state.mode !== "playing") return;

  state.slowmo = Math.max(0, state.slowmo - dt);
  const scaled = state.slowmo > 0 ? dt * 0.45 : dt;

  // The combo clock freezes in staged scenes so the meter stays up for the
  // screenshot; in real play it decays and resets the combo at zero.
  if (!state.staged && state.comboTimer > 0) {
    state.comboTimer -= scaled;
    if (state.comboTimer <= 0) state.combo = 0;
  }

  updateWaves(state, scaled, state.director, state.rng, audio);
  state.storm = isStormWave(state.wave);
  updateEntities(state, scaled, input, audio, events);

  // Staged play scene: keep the skiff hovering near its anchor with a fresh
  // dash trail, so the frame reads as mid-dash instead of drifted away.
  if (state.staged === "play") {
    const t = state.time;
    state.player.x = 640 + Math.sin(t * 1.1) * 28;
    state.player.y = 480 + Math.cos(t * 0.8) * 16;
    state.player.vx = 320;
    state.player.vy = -130;
    state.player.dashTime = 0.22;
    state.player.dashBoostUntil = Math.max(state.player.dashBoostUntil, t + 1);
  }
}

function render() {
  ctx.clearRect(0, 0, WORLD.w, WORLD.h);
  drawWorld(ctx, state);
  if (state.mode === "title") {
    drawTitle(ctx, state);
  } else if (state.mode === "playing" || state.mode === "paused") {
    drawHUD(ctx, state);
    if (state.mode === "paused") drawPause(ctx, state);
  } else if (state.mode === "over") {
    drawHUD(ctx, state);
    drawGameOver(ctx, state);
  }
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(125, 249, 255, ${state.flash * 0.5})`;
    ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  }
}

function handleGlobalKeys() {
  if (input.consumeMute()) {
    const muted = audio.toggleMute();
    state.banner = { text: muted ? "MUTED" : "SOUND ON", sub: "", t: 0, dur: 0.9 };
  }
  if (input.consumePause() && (state.mode === "playing" || state.mode === "paused")) {
    state.mode = state.mode === "playing" ? "paused" : "playing";
  }
  if (state.mode === "title" && (input.consumeStart() || input.mouse.down)) {
    input.mouse.down = false;
    startGame();
    return;
  }
  if (state.mode === "over" && input.consumeRestart()) {
    startGame();
    return;
  }
  if (state.mode === "playing" && input.consumeRestart()) {
    startGame();
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleGlobalKeys();
  if (state.mode !== "paused") update(dt);
  render();
  requestAnimationFrame(frame);
}

// Staged screenshot mode: build the deterministic scene, then let the loop
// animate it. Audio stays silent until a real gesture.
if (shotName) {
  applyShot(state, shotName);
  state.rng = mulberry32(1);
} else {
  const rng = state.rng;
  for (let i = 0; i < 12; i += 1) {
    const e = spawnEmber(rng, false);
    e.x = 24 + rng() * (WORLD.w - 48);
    e.y = 40 + rng() * 560;
    state.embers.push(e);
  }
}

canvas.addEventListener("mousedown", () => audio.ensure());
window.addEventListener("keydown", () => audio.ensure(), { once: true });
requestAnimationFrame(frame);
