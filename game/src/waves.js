// Wave director: spawn pacing, the difficulty curve, and the EMBER STORM
// that arrives every 5th wave. A wave lasts ~25s (30s for a storm), then
// the next wave starts with a clear bonus.

import { spawnEmber, spawnMoth, spawnCinder, spawnShieldPickup } from "./entities.js";
import { chance } from "./random.js";

export const WAVE_SECONDS = 25;
export const STORM_SECONDS = 30;

export function isStormWave(wave) {
  return wave % 5 === 0;
}

export function createDirector() {
  return {
    waveTime: 0,
    emberTimer: 0,
    mothTimer: 2.5,
    cinderTimer: 6,
    shieldTimer: 14,
  };
}

function emberInterval(wave, storm) {
  if (storm) return 0.16;
  return Math.max(0.34, 0.95 - wave * 0.06);
}

function mothInterval(wave, storm) {
  if (storm) return 1.1;
  return Math.max(1.6, 3.4 - wave * 0.18);
}

function cinderInterval(wave) {
  return Math.max(2.2, 6.5 - wave * 0.35);
}

export function updateWaves(state, dt, director, rng, audio) {
  const storm = isStormWave(state.wave);
  director.waveTime += dt;

  director.emberTimer -= dt;
  if (director.emberTimer <= 0) {
    director.emberTimer = emberInterval(state.wave, storm);
    const burst = storm ? 2 : 1;
    for (let i = 0; i < burst; i += 1) {
      state.embers.push(spawnEmber(rng, storm));
    }
  }

  director.mothTimer -= dt;
  if (director.mothTimer <= 0) {
    director.mothTimer = mothInterval(state.wave, storm);
    const count = storm ? 2 : 1;
    for (let i = 0; i < count; i += 1) {
      state.moths.push(spawnMoth(rng, state.wave));
    }
  }

  director.cinderTimer -= dt;
  if (director.cinderTimer <= 0) {
    director.cinderTimer = cinderInterval(state.wave);
    state.cinders.push(spawnCinder(rng));
  }

  director.shieldTimer -= dt;
  if (director.shieldTimer <= 0) {
    director.shieldTimer = 16 + rng() * 8;
    if (!state.player.shield && chance(rng, 0.8)) {
      state.pickups.push(spawnShieldPickup(rng));
    }
  }

  const limit = storm ? STORM_SECONDS : WAVE_SECONDS;
  if (director.waveTime >= limit) {
    director.waveTime = 0;
    director.mothTimer = 1.2;
    director.cinderTimer = 3;
    state.wave += 1;
    const bonus = 100 * state.wave;
    state.score += bonus;
    state.banner = { text: `WAVE ${state.wave}`, sub: `CLEAR BONUS +${bonus}`, t: 0, dur: 2.2 };
    if (isStormWave(state.wave)) {
      state.banner = {
        text: "EMBER STORM",
        sub: `WAVE ${state.wave} — HOLD ON`,
        t: 0,
        dur: 2.6,
      };
      audio.stormAlarm();
    } else {
      audio.waveClear();
    }
  }
}
