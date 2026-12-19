// Kitewing flight model: throttle, pitch, bank, stall, fuel and damage.
import { clamp, lerp, wrapAngle, PLANE } from './config.js';
import { groundAt, terrainHeight } from './world.js';

export function makeAircraft() {
  return {
    x: 0, y: 16, z: -420, heading: 0, pitch: 0, roll: 0,
    speed: 0, throttle: 0, verticalSpeed: 0, fuel: PLANE.tank,
    hull: 100, airborne: false, stalled: false, flaps: false,
    braking: false, propAngle: 0, gust: 0, time: 0,
  };
}

export function placeAirborne(plane, spot) {
  Object.assign(plane, spot);
  plane.airborne = true;
  return plane;
}

/**
 * Advance the aircraft one step. controls: {pitch, roll, throttleDelta,
 * brake}. Returns an event string: '', 'takeoff', 'landed', 'crashed',
 * 'splash' or 'hard'.
 */
export function stepFlight(plane, controls, dt) {
  plane.time += dt;
  plane.propAngle += dt * (4 + plane.throttle * 46);
  plane.throttle = clamp(plane.throttle + controls.throttleDelta * dt, 0, PLANE.maxThrottle);
  if (plane.fuel <= 0) plane.throttle = 0;
  plane.fuel = Math.max(0, plane.fuel - plane.throttle * PLANE.fuelBurn * dt);

  const targetRoll = controls.roll * PLANE.maxRoll;
  plane.roll += clamp(targetRoll - plane.roll, -PLANE.rollRate * dt, PLANE.rollRate * dt);
  const pitchAuthority = clamp(plane.speed / PLANE.cruiseSpeed, 0.25, 1.15);
  plane.pitch = clamp(
    plane.pitch + controls.pitch * PLANE.pitchRate * pitchAuthority * dt
      - plane.pitch * 0.22 * dt,
    -PLANE.maxPitch, PLANE.maxPitch,
  );

  // Engine thrust against drag, gravity along the flight path, flap lift.
  const thrust = plane.throttle * 15.5;
  const drag = 0.0016 * plane.speed * plane.speed + (plane.flaps ? 1.6 : 0)
    + (controls.brake ? 4.5 : 0);
  const gravityAlong = Math.sin(plane.pitch) * 9.8;
  plane.speed = clamp(plane.speed + (thrust - drag - gravityAlong) * dt, 0, PLANE.maxSpeed);

  plane.stalled = plane.airborne && plane.speed < PLANE.stallSpeed && !plane.flaps;
  if (plane.airborne) {
    const bankTurn = Math.sin(plane.roll) * PLANE.turnRate
      * clamp(plane.speed / PLANE.cruiseSpeed, 0.3, 1.2);
    plane.heading = wrapAngle(plane.heading + bankTurn * dt);
    const liftSink = plane.stalled ? -13 : 0;
    plane.verticalSpeed = Math.sin(plane.pitch) * plane.speed
      + (plane.flaps ? 2.2 : 0) + liftSink
      - Math.abs(Math.sin(plane.roll)) * 3.2;
  } else {
    plane.verticalSpeed = 0;
    plane.roll = lerp(plane.roll, 0, dt * 4);
    plane.pitch = lerp(plane.pitch, plane.speed > 34 ? 0.16 : 0, dt * 2);
  }

  // Gusts over the ridge: a slow push the pilot feels in the heading.
  plane.gust = Math.sin(plane.time * 0.23) * Math.cos(plane.time * 0.11);
  const gustPush = plane.airborne ? plane.gust * 2.4 : 0;
  const fx = Math.sin(plane.heading);
  const fz = Math.cos(plane.heading);
  const rx = Math.cos(plane.heading);
  const rz = -Math.sin(plane.heading);
  plane.x += (fx * plane.speed * Math.cos(plane.pitch) + rx * gustPush) * dt;
  plane.z += (fz * plane.speed * Math.cos(plane.pitch) + rz * gustPush) * dt;
  plane.y += plane.verticalSpeed * dt;

  const ground = groundAt(plane.x, plane.z);
  const terrain = terrainHeight(plane.x, plane.z);
  if (!plane.airborne) {
    plane.y = ground + 2;
    if (plane.speed > 38 && plane.pitch > 0.08) {
      plane.airborne = true;
      plane.y = ground + 6;
      return 'takeoff';
    }
    if (plane.speed > 30 && terrain < 2) return 'splash';
    return '';
  }
  if (plane.y <= ground + 2) {
    const onRunway = Math.abs(plane.x) < 46 && Math.abs(plane.z) < 520;
    const gentle = plane.verticalSpeed > -7 && Math.abs(plane.roll) < 0.35;
    plane.y = ground + 2;
    if (terrain < 2 && !onRunway) {
      plane.hull = Math.max(0, plane.hull - 34);
      plane.speed *= 0.4;
      plane.airborne = false;
      return 'splash';
    }
    if (!gentle || plane.speed > 72) {
      plane.hull = Math.max(0, plane.hull - (plane.speed > 72 ? 55 : 30));
      plane.speed *= 0.45;
      plane.airborne = false;
      plane.pitch = 0;
      return plane.hull <= 0 ? 'crashed' : 'hard';
    }
    plane.airborne = false;
    plane.pitch = 0;
    plane.verticalSpeed = 0;
    return onRunway ? 'landed' : 'hard';
  }
  if (plane.y > 1500) plane.y = 1500;
  return '';
}

export function refuelAndRepair(plane) {
  plane.fuel = PLANE.tank;
  plane.hull = Math.min(100, plane.hull + 45);
}
