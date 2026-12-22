// Keyboard + mouse + touch input. Arrows/WASD drive, Shift/Space drifts,
// E or a click fires the item, and on-screen zones make it touch-playable.

export function createInput(canvas, hooks) {
  const input = { up: false, down: false, left: false, right: false, drift: false };
  const keys = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ShiftLeft: 'drift', ShiftRight: 'drift', Space: 'drift',
  };
  window.addEventListener('keydown', (e) => {
    if (keys[e.code]) { input[keys[e.code]] = true; e.preventDefault(); }
    if (e.code === 'KeyE' || e.code === 'KeyF') hooks.onItem();
    if (e.code === 'Enter') hooks.onConfirm();
    if (e.code === 'KeyP' || e.code === 'Escape') hooks.onPause();
    if (e.code === 'KeyR') hooks.onRestart();
    if (e.code === 'KeyM') hooks.onMute();
    hooks.onAnyInput();
  });
  window.addEventListener('keyup', (e) => {
    if (keys[e.code]) input[keys[e.code]] = false;
  });

  // Mouse: click = item / confirm. Holding left/right third steers.
  let mouseSteer = 0;
  canvas.addEventListener('pointerdown', (e) => {
    hooks.onAnyInput();
    const rect = canvas.getBoundingClientRect();
    const fx = (e.clientX - rect.left) / rect.width;
    const fy = (e.clientY - rect.top) / rect.height;
    if (e.pointerType === 'touch') {
      if (fy > 0.72 && fx < 0.3) mouseSteer = -1;
      else if (fy > 0.72 && fx > 0.7) mouseSteer = 1;
      else if (fy > 0.72) input.drift = true;
      else hooks.onItemOrConfirm();
      input.up = true;
    } else {
      hooks.onItemOrConfirm();
    }
  });
  const release = () => { mouseSteer = 0; input.drift = false; if (input.touchUp) input.up = false; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', release);

  return {
    read() {
      return {
        up: input.up, down: input.down,
        left: input.left || mouseSteer < 0,
        right: input.right || mouseSteer > 0,
        drift: input.drift,
      };
    },
  };
}
