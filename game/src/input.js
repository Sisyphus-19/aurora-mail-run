// input.js — keyboard, mouse and touch steering for the mail plane.
export function createInput(canvas, hooks) {
  const input = {
    left: false, right: false, up: false, down: false,
    throttleUp: false, throttleDown: false, boost: false,
    pointerActive: false, pointerX: 0.5, pointerY: 0.5,
    axisX: 0, axisY: 0,
  };
  const keyMap = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', ArrowDown: 'down',
    KeyW: 'throttleUp', KeyS: 'throttleDown',
    Space: 'boost',
  };
  window.addEventListener('keydown', (e) => {
    if (keyMap[e.code]) { input[keyMap[e.code]] = true; e.preventDefault(); }
    if (e.code === 'Enter') hooks.onConfirm();
    if (e.code === 'KeyR') hooks.onRestart();
    if (e.code === 'KeyP' || e.code === 'Escape') hooks.onPause();
    if (e.code === 'KeyM') hooks.onMute();
    if (e.code === 'KeyC') hooks.onCamera();
  });
  window.addEventListener('keyup', (e) => {
    if (keyMap[e.code]) { input[keyMap[e.code]] = false; e.preventDefault(); }
  });
  function setPointer(e) {
    const rect = canvas.getBoundingClientRect();
    input.pointerX = (e.clientX - rect.left) / rect.width;
    input.pointerY = (e.clientY - rect.top) / rect.height;
    input.pointerActive = true;
  }
  canvas.addEventListener('pointermove', setPointer);
  canvas.addEventListener('pointerdown', (e) => { setPointer(e); hooks.onConfirm(); });
  canvas.addEventListener('pointerleave', () => { input.pointerActive = false; });
  input.update = (state) => {
    let ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let ay = (input.up ? 1 : 0) - (input.down ? 1 : 0);
    if (input.pointerActive && ax === 0 && ay === 0) {
      ax = clampAxis((input.pointerX - 0.5) * 2.4);
      ay = clampAxis((0.52 - input.pointerY) * 2.2);
    }
    input.axisX = ax;
    input.axisY = ay;
    if (input.throttleUp) state.throttle = Math.min(1, state.throttle + 0.012);
    if (input.throttleDown) state.throttle = Math.max(0.12, state.throttle - 0.012);
  };
  return input;
}
function clampAxis(v) { return Math.max(-1, Math.min(1, v)); }
