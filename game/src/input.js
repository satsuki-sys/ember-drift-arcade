// Keyboard + mouse input. Keys are tracked live; one-shot actions (dash,
// pause, mute, start, restart) are queued and consumed by the game loop so
// a single press never fires twice.

const MOVE_KEYS = new Set([
  "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown",
  "KeyA", "KeyD", "KeyW", "KeyS",
]);

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 640, y: 600, active: false, down: false },
    dashQueued: false,
    pauseQueued: false,
    muteQueued: false,
    startQueued: false,
    restartQueued: false,
  };

  function queueDash() {
    input.dashQueued = true;
  }

  window.addEventListener("keydown", (event) => {
    if (event.repeat) return;
    input.keys.add(event.code);
    if (event.code === "Space" || event.code === "ShiftLeft" || event.code === "ShiftRight") {
      queueDash();
      event.preventDefault();
    } else if (event.code === "KeyP") {
      input.pauseQueued = true;
    } else if (event.code === "KeyM") {
      input.muteQueued = true;
    } else if (event.code === "Enter") {
      input.startQueued = true;
    } else if (event.code === "KeyR") {
      input.restartQueued = true;
    }
    if (MOVE_KEYS.has(event.code) || event.code.startsWith("Arrow")) {
      event.preventDefault();
    }
  });

  window.addEventListener("keyup", (event) => {
    input.keys.delete(event.code);
  });

  window.addEventListener("blur", () => {
    input.keys.clear();
    input.mouse.down = false;
  });

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  canvas.addEventListener("mousemove", (event) => {
    const p = canvasPoint(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.active = true;
  });

  canvas.addEventListener("mousedown", (event) => {
    const p = canvasPoint(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.active = true;
    input.mouse.down = true;
    if (event.button === 0 || event.button === 2) queueDash();
  });

  window.addEventListener("mouseup", () => {
    input.mouse.down = false;
  });

  canvas.addEventListener("contextmenu", (event) => event.preventDefault());

  // Steering intent: -1..1 on each axis from the held movement keys.
  input.axis = function axis() {
    let x = 0;
    let y = 0;
    if (input.keys.has("ArrowLeft") || input.keys.has("KeyA")) x -= 1;
    if (input.keys.has("ArrowRight") || input.keys.has("KeyD")) x += 1;
    if (input.keys.has("ArrowUp") || input.keys.has("KeyW")) y -= 1;
    if (input.keys.has("ArrowDown") || input.keys.has("KeyS")) y += 1;
    return { x, y };
  };

  input.consumeDash = function consumeDash() {
    const queued = input.dashQueued;
    input.dashQueued = false;
    return queued;
  };

  input.consumePause = function consumePause() {
    const queued = input.pauseQueued;
    input.pauseQueued = false;
    return queued;
  };

  input.consumeMute = function consumeMute() {
    const queued = input.muteQueued;
    input.muteQueued = false;
    return queued;
  };

  input.consumeStart = function consumeStart() {
    const queued = input.startQueued;
    input.startQueued = false;
    return queued;
  };

  input.consumeRestart = function consumeRestart() {
    const queued = input.restartQueued;
    input.restartQueued = false;
    return queued;
  };

  return input;
}
