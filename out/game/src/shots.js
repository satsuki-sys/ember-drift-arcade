// ?shot= staging: deterministic scenes for screenshots, built from the
// game's own entities with seed 1. The live loop keeps animating them, so
// a screenshot taken ~1.5s after load shows a settled, lively frame.
// Staged scenes are damage-proof (state.staged): lives, shield and combo
// hold still for the camera while embers and moths keep moving.

import { mulberry32, range } from "./random.js";
import {
  createPlayer,
  spawnEmber,
  spawnMoth,
  spawnCinder,
  spawnParticles,
  WORLD,
} from "./entities.js";
import { isStormWave } from "./waves.js";

function placeEmbers(state, rng, count, yMin, yMax) {
  for (let i = 0; i < count; i += 1) {
    const e = spawnEmber(rng, state.storm);
    e.x = range(rng, 60, WORLD.w - 60);
    e.y = range(rng, yMin, yMax);
    state.embers.push(e);
  }
}

function placeMoths(state, rng, count) {
  for (let i = 0; i < count; i += 1) {
    const m = spawnMoth(rng, state.wave);
    m.x = range(rng, 120, WORLD.w - 120);
    m.y = range(rng, 130, 420);
    state.moths.push(m);
  }
}

function seedDirector(state) {
  // Hold the director back for the first seconds so the staged layout, not
  // fresh spawns, dominates the frame.
  state.director.emberTimer = 0.4;
  state.director.mothTimer = 4;
  state.director.cinderTimer = 5;
  state.director.shieldTimer = 20;
  state.director.waveTime = 0;
}

export function applyShot(state, name) {
  const rng = mulberry32(1);
  state.embers = [];
  state.moths = [];
  state.cinders = [];
  state.particles = [];
  state.pickups = [];
  state.banner = null;
  state.storm = false;
  state.player = createPlayer();
  state.time = 0;
  state.staged = name;
  seedDirector(state);

  if (name === "title") {
    state.mode = "title";
    state.score = 0;
    state.lives = 3;
    state.wave = 1;
    state.combo = 0;
    state.best = 4870;
    placeEmbers(state, rng, 16, 60, 560);
    state.player.x = 640;
    state.player.y = 560;
    return;
  }

  if (name === "play") {
    state.mode = "playing";
    state.score = 1250;
    state.lives = 3;
    state.wave = 3;
    state.combo = 12;
    state.comboTimer = 5;
    state.best = 4870;
    state.player.x = 640;
    state.player.y = 480;
    state.player.vx = 320;
    state.player.vy = -130;
    state.player.dashTime = 0.22;
    state.player.dashCd = 0.4;
    state.player.dashBoostUntil = 999;
    for (let i = 0; i < 12; i += 1) {
      state.player.trail.push({ x: 640 - i * 26, y: 480 + i * 10, age: i * 0.02 });
    }
    placeEmbers(state, rng, 11, 120, 560);
    placeMoths(state, rng, 2);
    // One ember right in the skiff's path, about to be caught.
    const near = spawnEmber(rng, false);
    near.x = 700;
    near.y = 440;
    state.embers.push(near);
    return;
  }

  if (name === "storm") {
    state.mode = "playing";
    state.storm = isStormWave(5);
    state.score = 3400;
    state.lives = 3;
    state.wave = 5;
    state.combo = 9;
    state.comboTimer = 5;
    state.best = 4870;
    state.player.x = 560;
    state.player.y = 520;
    state.player.vx = -260;
    state.player.vy = -120;
    state.player.shield = true;
    placeEmbers(state, rng, 30, 40, 620);
    placeMoths(state, rng, 8);
    for (let i = 0; i < 4; i += 1) {
      const c = spawnCinder(rng);
      c.x = range(rng, 100, WORLD.w - 100);
      c.y = range(rng, 80, 420);
      state.cinders.push(c);
    }
    spawnParticles(state.particles, 560, 520, "#ffd27a", 18, 200);
    state.banner = { text: "EMBER STORM", sub: "WAVE 5 — HOLD ON", t: 0.4, dur: 2.6 };
    return;
  }

  if (name === "over") {
    state.mode = "over";
    state.score = 4870;
    state.lives = 0;
    state.wave = 7;
    state.combo = 0;
    state.best = 4870;
    placeEmbers(state, rng, 10, 80, 500);
    spawnParticles(state.particles, 640, 500, "#ff5d73", 24, 240);
    spawnParticles(state.particles, 640, 500, "#ffd27a", 16, 180);
    return;
  }

  // Unknown ?shot= value: fall back to the title screen.
  state.mode = "title";
  state.score = 0;
  state.lives = 3;
  state.wave = 1;
  state.best = 4870;
  placeEmbers(state, rng, 12, 60, 560);
}
