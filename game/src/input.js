// Keyboard and mouse: arrows/WASD steer, Shift/Ctrl work the throttle,
// the mouse banks and pitches toward where the pilot points.
import { clamp } from './config.js';

export function makeInput(canvas) {
  const input = {
    keys: new Set(), mouseX: 0, mouseY: 0, mouseActive: false,
    pressed: new Set(),
  };
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (!input.keys.has(key)) input.pressed.add(key);
    input.keys.add(key);
  });
  window.addEventListener('keyup', (event) => input.keys.delete(event.key.toLowerCase()));
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    input.mouseY = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
    input.mouseActive = true;
  });
  canvas.addEventListener('pointerleave', () => { input.mouseActive = false; });
  return input;
}

export function takePressed(input, key) {
  if (!input.pressed.has(key)) return false;
  input.pressed.delete(key);
  return true;
}

/** Translate held keys and mouse position into flight controls. */
export function readControls(input) {
  const keys = input.keys;
  let pitch = 0;
  let roll = 0;
  if (keys.has('arrowup') || keys.has('w')) pitch += 1;
  if (keys.has('arrowdown') || keys.has('s')) pitch -= 1;
  if (keys.has('arrowleft') || keys.has('a')) roll -= 1;
  if (keys.has('arrowright') || keys.has('d')) roll += 1;
  if (input.mouseActive && pitch === 0 && roll === 0) {
    roll = clamp(input.mouseX * 1.25, -1, 1);
    pitch = clamp(-input.mouseY * 1.1, -1, 1);
    if (Math.abs(roll) < 0.08) roll = 0;
    if (Math.abs(pitch) < 0.08) pitch = 0;
  }
  let throttleDelta = 0;
  if (keys.has('shift')) throttleDelta += 0.55;
  if (keys.has('control')) throttleDelta -= 0.55;
  if (keys.has('e')) throttleDelta += 0.55;
  if (keys.has('q')) throttleDelta -= 0.55;
  return { pitch, roll, throttleDelta, brake: keys.has('b') };
}
