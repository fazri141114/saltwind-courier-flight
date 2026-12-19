// The courier sortie: ring gates, a cargo drop, then home to land.
import { RINGS, CARGO_TARGET } from './world.js';

export const PHASES = { rings: 'rings', cargo: 'cargo', land: 'land', done: 'done' };

export function makeSortie() {
  return {
    phase: PHASES.rings,
    ringIndex: 0,
    score: 0,
    clock: 0,
    message: 'Thread the gold ring gates over the Ember Coast.',
    messageTime: 6,
    cargo: { carried: true, dropped: false, x: 0, y: 0, z: 0, vy: 0, landed: false, hit: false },
    finished: false,
    outcome: '',
  };
}

export function currentObjective(sortie) {
  if (sortie.phase === PHASES.rings) {
    const ring = RINGS[sortie.ringIndex];
    return { x: ring.x, y: ring.y, z: ring.z, label: `RING ${sortie.ringIndex + 1}/${RINGS.length}` };
  }
  if (sortie.phase === PHASES.cargo) {
    return { x: CARGO_TARGET.x, y: CARGO_TARGET.y, z: CARGO_TARGET.z, label: 'DROP ZONE' };
  }
  return { x: 0, y: 16, z: 0, label: 'HOME RUNWAY' };
}

function say(sortie, text) {
  sortie.message = text;
  sortie.messageTime = 6;
}

/**
 * Advance the sortie. flightEvent comes from the flight model; dropPressed
 * is the pilot's Space key this step. Returns a chime name or ''.
 */
export function stepSortie(sortie, plane, flightEvent, dropPressed, dt) {
  if (sortie.finished) return '';
  sortie.clock += dt;
  sortie.messageTime = Math.max(0, sortie.messageTime - dt);
  let chime = '';

  if (flightEvent === 'takeoff') say(sortie, 'Airborne! Climb gently and chase the gold ring.');
  if (flightEvent === 'splash') say(sortie, 'You ditched in the sea. Hull hurt — throttle up and lift off.');
  if (flightEvent === 'hard') say(sortie, 'Hard arrival. The kitewing is bent but still flying.');
  if (flightEvent === 'crashed' || plane.hull <= 0) {
    sortie.finished = true;
    sortie.outcome = 'The kitewing came apart on the coast. The mail is wet, the pilot is fine.';
    return 'crash';
  }
  if (plane.fuel <= 0 && !plane.airborne && plane.speed < 2) {
    sortie.finished = true;
    sortie.outcome = 'Out of fuel on the ground, short of home. The coast keeps the parcel tonight.';
    return 'crash';
  }

  if (sortie.phase === PHASES.rings && plane.airborne) {
    const ring = RINGS[sortie.ringIndex];
    const dx = plane.x - ring.x;
    const dy = plane.y - ring.y;
    const dz = plane.z - ring.z;
    if (dx * dx + dy * dy + dz * dz < ring.radius * ring.radius) {
      sortie.ringIndex += 1;
      const clean = Math.abs(plane.roll) < 0.5 ? 150 : 100;
      sortie.score += clean;
      chime = 'ring';
      if (sortie.ringIndex >= RINGS.length) {
        sortie.phase = PHASES.cargo;
        say(sortie, 'All rings threaded! Carry the parcel to the drop zone at Shoal Town — Space to drop.');
      } else {
        say(sortie, `Ring ${sortie.ringIndex} clean. Next gate ahead, watch your fuel.`);
      }
    }
  }

  if (sortie.phase === PHASES.cargo) {
    const cargo = sortie.cargo;
    if (dropPressed && cargo.carried && plane.airborne) {
      cargo.carried = false;
      cargo.dropped = true;
      cargo.x = plane.x; cargo.y = plane.y - 4; cargo.z = plane.z;
      cargo.vy = plane.verticalSpeed;
      say(sortie, 'Parcel away under its little parachute…');
      chime = 'drop';
    }
    if (cargo.dropped && !cargo.landed) {
      cargo.vy = Math.max(cargo.vy - 9.8 * dt, -7);
      cargo.y += cargo.vy * dt;
      cargo.x += Math.sin(plane.time * 0.4) * 2 * dt;
      if (cargo.y <= CARGO_TARGET.y + 2) {
        cargo.landed = true;
        const dx = cargo.x - CARGO_TARGET.x;
        const dz = cargo.z - CARGO_TARGET.z;
        const miss = Math.hypot(dx, dz);
        cargo.hit = miss < CARGO_TARGET.radius;
        if (cargo.hit) {
          sortie.score += miss < 60 ? 400 : 250;
          say(sortie, 'Parcel delivered on the mark! Now bring her home to the runway.');
          chime = 'ring';
        } else {
          sortie.score += 60;
          say(sortie, 'Parcel landed wide of the mark. Still counts — now land at home.');
        }
        sortie.phase = PHASES.land;
      }
    }
  }

  if (flightEvent === 'landed') {
    if (sortie.phase === PHASES.land) {
      const fuelBonus = Math.round(plane.fuel * 2);
      const hullBonus = Math.round(plane.hull);
      sortie.score += 300 + fuelBonus + hullBonus;
      sortie.finished = true;
      sortie.outcome = `Home safe. Fuel bonus ${fuelBonus}, hull bonus ${hullBonus}. The Ember Coast mail is delivered.`;
      chime = 'win';
    } else {
      say(sortie, 'Touched down at home: refuelled and patched. Throttle up to fly on.');
      chime = 'ring';
    }
  }
  return chime;
}
