// Saltwind Courier entry point: screens, the fixed-step loop, and the
// staged screenshot scenes (?shot=cover|rings|drop|landing).
import { STEP, VIEW } from './config.js';
import { makeAircraft, placeAirborne, stepFlight } from './flight.js';
import { makeSortie, stepSortie } from './missions.js';
import { makeInput, readControls, takePressed } from './input.js';
import { makeAudio } from './audio.js';
import { drawScene } from './render.js';
import { drawHud, drawTitle, drawEndCard } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const fallback = document.getElementById('fallback');
if (fallback) fallback.remove();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const plane = makeAircraft();
const sortie = makeSortie();
const input = makeInput(canvas);
const audio = makeAudio();
let screen = 'title';
let cockpit = false;
let shake = 0;

function stageShot(name) {
  // Real game state, staged for the camera: same renderer, same HUD.
  screen = 'play';
  if (name === 'cover') {
    placeAirborne(plane, {
      x: -70, y: 255, z: 1020, heading: 0.14, pitch: 0.03, roll: -0.3,
      speed: 57, throttle: 0.72, fuel: 88, hull: 100,
    });
    sortie.ringIndex = 0;
    sortie.score = 0;
    sortie.clock = 42;
    sortie.message = 'Thread the gold ring gates over the Ember Coast.';
    sortie.messageTime = 9;
  } else if (name === 'rings') {
    placeAirborne(plane, {
      x: 1080, y: 392, z: 2980, heading: 0.62, pitch: 0.08, roll: 0.48,
      speed: 63, throttle: 0.8, fuel: 74, hull: 96,
    });
    sortie.ringIndex = 2;
    sortie.score = 300;
    sortie.clock = 118;
    sortie.message = 'Ring 2 clean. Next gate ahead, watch your fuel.';
    sortie.messageTime = 9;
  } else if (name === 'drop') {
    placeAirborne(plane, {
      x: 2380, y: 360, z: 1180, heading: 0.72, pitch: -0.02, roll: -0.22,
      speed: 52, throttle: 0.58, fuel: 61, hull: 92,
    });
    sortie.phase = 'cargo';
    sortie.ringIndex = 8;
    sortie.score = 1250;
    sortie.clock = 286;
    sortie.cargo = {
      carried: false, dropped: true, x: 2620, y: 250, z: 1420,
      vy: -7, landed: false, hit: false,
    };
    sortie.message = 'Parcel away under its little parachute…';
    sortie.messageTime = 9;
  } else if (name === 'landing') {
    placeAirborne(plane, {
      x: 36, y: 128, z: -1180, heading: 0.03, pitch: -0.09, roll: 0.1,
      speed: 41, throttle: 0.3, fuel: 44, hull: 90, flaps: true,
    });
    sortie.phase = 'land';
    sortie.ringIndex = 8;
    sortie.score = 1650;
    sortie.clock = 372;
    sortie.message = 'Final approach: flaps down, gentle on the coral kitewing.';
    sortie.messageTime = 9;
  }
  plane.time = 12.4;
}

function resetRun() {
  Object.assign(plane, makeAircraft());
  Object.assign(sortie, makeSortie());
  screen = 'play';
  shake = 0;
}

function update(dt) {
  if (takePressed(input, 'c')) cockpit = !cockpit;
  if (takePressed(input, 'm')) audio.toggleMute();
  if (takePressed(input, 'f')) plane.flaps = !plane.flaps;
  if (screen === 'title') {
    // Attract mode: the coast drifts past behind the title card.
    placeAirborne(plane, {
      x: Math.sin(performance.now() * 0.00004) * 500,
      y: 330, z: 900 + Math.cos(performance.now() * 0.00003) * 500,
      heading: 0.35 + Math.sin(performance.now() * 0.00005) * 0.3,
      pitch: 0.04, roll: -0.3, speed: 56, throttle: 0.7,
    });
    plane.time += dt;
    plane.propAngle += dt * 30;
    if (takePressed(input, 'enter') || takePressed(input, ' ')) {
      audio.start();
      resetRun();
    }
    return;
  }
  if (screen === 'over') {
    if (takePressed(input, 'r') || takePressed(input, 'enter')) {
      audio.start();
      resetRun();
    }
    return;
  }
  if (takePressed(input, 'p')) {
    screen = screen === 'paused' ? 'play' : 'paused';
  }
  if (screen === 'paused') return;
  const controls = readControls(input);
  const event = stepFlight(plane, controls, dt);
  const dropPressed = takePressed(input, ' ');
  const chime = stepSortie(sortie, plane, event, dropPressed, dt);
  if (event === 'landed' && !sortie.finished) {
    plane.fuel = 100;
    plane.hull = Math.min(100, plane.hull + 45);
  }
  if (chime) audio.chime(chime);
  if (event === 'hard' || event === 'splash' || event === 'crashed') shake = 16;
  shake = Math.max(0, shake - dt * 26);
  audio.update(plane);
  if (sortie.finished) screen = 'over';
}

function draw() {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawScene(ctx, plane, sortie, cockpit, shake);
  if (screen === 'title') drawTitle(ctx, plane, sortie);
  else if (screen === 'over') drawEndCard(ctx, plane, sortie);
  else {
    drawHud(ctx, plane, sortie);
    if (screen === 'paused') {
      ctx.save();
      ctx.fillStyle = 'rgba(10,16,28,0.5)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.fillStyle = '#fff3d8';
      ctx.font = '700 44px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('Paused — P to fly on', VIEW.width / 2, VIEW.height / 2);
      ctx.restore();
    }
  }
}

if (shot) {
  stageShot(shot);
  draw();
} else {
  let last = performance.now();
  let accumulator = 0;
  const frame = (now) => {
    accumulator += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (accumulator >= STEP) {
      update(STEP);
      accumulator -= STEP;
    }
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  canvas.addEventListener('pointerdown', () => {
    audio.start();
    if (screen === 'title') resetRun();
  });
}
