// HUD and screens, drawn on the canvas (no DOM overlays): score at the
// top centre, lives top-left, wave top-right, combo meter under the score,
// plus title, pause and game-over screens.

import { WORLD } from "./entities.js";

export function comboMultiplier(combo) {
  return 1 + Math.floor(combo / 4);
}

function heart(ctx, x, y, size, filled, time) {
  const pulse = filled ? 1 + Math.sin(time * 4 + x) * 0.07 : 1;
  const s = size * pulse;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 10, s / 10);
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-11, -2, -7, -11, 0, -5);
  ctx.bezierCurveTo(7, -11, 11, -2, 0, 8);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = "#ff5d73";
    ctx.shadowColor = "rgba(255, 93, 115, 0.9)";
    ctx.shadowBlur = 12;
    ctx.fill();
  } else {
    ctx.strokeStyle = "rgba(255, 93, 115, 0.4)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawHUD(ctx, state) {
  const { time } = state;
  ctx.textBaseline = "alphabetic";

  // Lives: glowing hearts, top-left.
  ctx.textAlign = "left";
  ctx.font = "bold 13px Verdana, sans-serif";
  ctx.fillStyle = "rgba(207, 210, 255, 0.85)";
  ctx.fillText("LIVES", 28, 30);
  for (let i = 0; i < 3; i += 1) {
    heart(ctx, 52 + i * 34, 52, 11, i < state.lives, time);
  }
  if (state.player.shield) {
    ctx.fillStyle = "#7df9ff";
    ctx.font = "bold 13px Verdana, sans-serif";
    ctx.fillText("SHIELD", 28, 84);
  }

  // Score: big, top-centre.
  ctx.textAlign = "center";
  ctx.font = "bold 15px Verdana, sans-serif";
  ctx.fillStyle = "rgba(207, 210, 255, 0.85)";
  ctx.fillText("SCORE", WORLD.w / 2, 30);
  ctx.font = "bold 44px Verdana, sans-serif";
  ctx.fillStyle = "#ffe9b0";
  ctx.shadowColor = "rgba(255, 166, 48, 0.8)";
  ctx.shadowBlur = 18;
  ctx.fillText(String(state.score), WORLD.w / 2, 72);
  ctx.shadowBlur = 0;

  // Combo meter under the score.
  if (state.combo > 1) {
    const mult = comboMultiplier(state.combo);
    ctx.font = "bold 18px Verdana, sans-serif";
    ctx.fillStyle = mult >= 4 ? "#ffb020" : "#ffd27a";
    ctx.fillText(`COMBO x${mult}  ·  ${state.combo} in a row`, WORLD.w / 2, 102);
    const frac = Math.min(1, Math.max(0, state.comboTimer / 2.5));
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.fillRect(WORLD.w / 2 - 70, 112, 140, 5);
    ctx.fillStyle = "#ffb020";
    ctx.fillRect(WORLD.w / 2 - 70, 112, 140 * frac, 5);
  }

  // Wave: top-right.
  ctx.textAlign = "right";
  ctx.font = "bold 15px Verdana, sans-serif";
  ctx.fillStyle = "rgba(207, 210, 255, 0.85)";
  ctx.fillText("WAVE", WORLD.w - 28, 30);
  ctx.font = "bold 44px Verdana, sans-serif";
  ctx.fillStyle = state.storm ? "#ff8a3d" : "#a5f3fc";
  ctx.fillText(String(state.wave), WORLD.w - 28, 72);
  if (state.storm) {
    ctx.font = "bold 14px Verdana, sans-serif";
    ctx.fillStyle = "#ff8a3d";
    ctx.fillText("EMBER STORM", WORLD.w - 28, 128);
  }

  // Dash ready flash.
  if (state.mode === "playing" && state.player.dashCd <= 0 && state.player.dashBoostUntil < state.time) {
    ctx.textAlign = "center";
    ctx.font = "bold 13px Verdana, sans-serif";
    ctx.fillStyle = "rgba(125, 249, 255, 0.75)";
    ctx.fillText("DASH READY — SPACE", WORLD.w / 2, WORLD.h - 18);
  }

  // Wave banner.
  if (state.banner && state.banner.t < state.banner.dur) {
    const a = state.banner.t < 0.3 ? state.banner.t / 0.3 : state.banner.t > state.banner.dur - 0.5 ? (state.banner.dur - state.banner.t) / 0.5 : 1;
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.textAlign = "center";
    ctx.font = "bold 54px Verdana, sans-serif";
    ctx.fillStyle = "#ffe9b0";
    ctx.shadowColor = "rgba(255, 166, 48, 0.9)";
    ctx.shadowBlur = 24;
    ctx.fillText(state.banner.text, WORLD.w / 2, 300);
    ctx.shadowBlur = 0;
    ctx.font = "bold 20px Verdana, sans-serif";
    ctx.fillStyle = "#cfd2ff";
    ctx.fillText(state.banner.sub, WORLD.w / 2, 336);
    ctx.globalAlpha = 1;
  }
}

function dim(ctx, alpha) {
  ctx.fillStyle = `rgba(4, 5, 20, ${alpha})`;
  ctx.fillRect(0, 0, WORLD.w, WORLD.h);
}

function bigTitle(ctx, text, y, color, size = 84) {
  ctx.textAlign = "center";
  ctx.font = `bold ${size}px Verdana, sans-serif`;
  ctx.fillStyle = color;
  ctx.shadowColor = "rgba(255, 166, 48, 0.85)";
  ctx.shadowBlur = 30;
  ctx.fillText(text, WORLD.w / 2, y);
  ctx.shadowBlur = 0;
}

export function drawTitle(ctx, state) {
  dim(ctx, 0.45);
  bigTitle(ctx, "EMBER DRIFT", 190, "#ffe9b0");
  ctx.textAlign = "center";
  ctx.font = "bold 24px Verdana, sans-serif";
  ctx.fillStyle = "#a5f3fc";
  ctx.fillText("catch embers · dodge moths", WORLD.w / 2, 236);

  ctx.font = "17px Verdana, sans-serif";
  ctx.fillStyle = "#cfd2ff";
  const lines = [
    "Arrows / WASD or mouse — fly your firefly skiff",
    "Space / Shift / click — dash (embers are worth double for 2s after a dash)",
    "Graze a moth without touching it — bonus points + slow-mo",
    "Catch the glowing ring — a shield absorbs one hit",
    "P — pause      M — mute      R — restart",
  ];
  lines.forEach((line, i) => ctx.fillText(line, WORLD.w / 2, 306 + i * 30));

  if (state.best > 0) {
    ctx.font = "bold 20px Verdana, sans-serif";
    ctx.fillStyle = "#ffb020";
    ctx.fillText(`BEST  ${state.best}`, WORLD.w / 2, 500);
  }

  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) {
    ctx.font = "bold 26px Verdana, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText("PRESS ENTER  or  CLICK TO START", WORLD.w / 2, 566);
  }
}

export function drawPause(ctx, state) {
  dim(ctx, 0.55);
  bigTitle(ctx, "PAUSED", 320, "#a5f3fc", 72);
  ctx.textAlign = "center";
  ctx.font = "20px Verdana, sans-serif";
  ctx.fillStyle = "#cfd2ff";
  ctx.fillText("Press P to keep flying", WORLD.w / 2, 380);
  ctx.font = "17px Verdana, sans-serif";
  ctx.fillText(`Score ${state.score}   ·   Wave ${state.wave}`, WORLD.w / 2, 420);
}

export function drawGameOver(ctx, state) {
  dim(ctx, 0.6);
  bigTitle(ctx, "GAME OVER", 190, "#ff5d73", 76);
  ctx.textAlign = "center";
  ctx.font = "bold 18px Verdana, sans-serif";
  ctx.fillStyle = "rgba(207, 210, 255, 0.9)";
  ctx.fillText("FINAL SCORE", WORLD.w / 2, 258);
  ctx.font = "bold 96px Verdana, sans-serif";
  ctx.fillStyle = "#ffe9b0";
  ctx.shadowColor = "rgba(255, 166, 48, 0.9)";
  ctx.shadowBlur = 30;
  ctx.fillText(String(state.score), WORLD.w / 2, 356);
  ctx.shadowBlur = 0;

  ctx.font = "bold 22px Verdana, sans-serif";
  ctx.fillStyle = "#a5f3fc";
  ctx.fillText(`WAVE ${state.wave} REACHED`, WORLD.w / 2, 414);
  ctx.fillStyle = state.score >= state.best && state.score > 0 ? "#ffb020" : "#cfd2ff";
  ctx.fillText(
    state.score >= state.best && state.score > 0 ? `NEW BEST  ${state.best}` : `BEST  ${state.best}`,
    WORLD.w / 2,
    452,
  );

  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) {
    ctx.font = "bold 26px Verdana, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText("PRESS R TO FLY AGAIN", WORLD.w / 2, 540);
  }
}
