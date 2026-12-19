// Chase-camera rendering of the Ember Coast: sky, sea, island mesh,
// runway, rings, towns and clouds, all projected from the aircraft.
import { clamp, lerp, wrapAngle, COLOURS, COAST, VIEW } from './config.js';
import { ISLANDS, RINGS, CARGO_TARGET, terrainHeight } from './world.js';

export function makeCamera(plane, cockpit) {
  const back = cockpit ? 6 : 42;
  const up = cockpit ? 4 : 15;
  const fx = Math.sin(plane.heading);
  const fz = Math.cos(plane.heading);
  return {
    x: plane.x - fx * back,
    y: plane.y + up,
    z: plane.z - fz * back,
    heading: plane.heading,
    pitch: plane.pitch * 0.55 - 0.045,
    roll: plane.roll * 0.72,
    fx, fz,
    rx: Math.cos(plane.heading),
    rz: -Math.sin(plane.heading),
  };
}

export function project(camera, x, y, z) {
  const dx = x - camera.x;
  const dy = y - camera.y;
  const dz = z - camera.z;
  const side = dx * camera.rx + dz * camera.rz;
  const ahead = dx * camera.fx + dz * camera.fz;
  const cosP = Math.cos(camera.pitch);
  const sinP = Math.sin(camera.pitch);
  const depth = ahead * cosP + dy * sinP;
  if (depth < 4) return null;
  const up = dy * cosP - ahead * sinP;
  let sx = (side / depth) * VIEW.focal;
  let sy = -(up / depth) * VIEW.focal;
  const cosR = Math.cos(-camera.roll);
  const sinR = Math.sin(-camera.roll);
  const rotatedX = sx * cosR - sy * sinR;
  const rotatedY = sx * sinR + sy * cosR;
  sx = VIEW.width / 2 + rotatedX;
  sy = VIEW.horizonY + rotatedY;
  return { x: sx, y: sy, depth, scale: VIEW.focal / depth };
}

import { BOATS, CLOUDS, LIGHTHOUSE, TOWNS, TREES, TURBINES, landColour } from './world.js';
import { drawAircraft, drawCockpitNose } from './aircraft.js';
import { currentObjective } from './missions.js';

function poly(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawSky(ctx, camera, plane) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, '#2d5a8f');
  grad.addColorStop(0.38, '#7fb2d9');
  grad.addColorStop(0.58, '#f6c177');
  grad.addColorStop(0.72, '#f29a6b');
  grad.addColorStop(1, '#2e739e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Sun low over the western sea, placed by heading so it tracks the turn.
  const sunBearing = wrapAngle(-1.15 - camera.heading);
  const sunX = VIEW.width / 2 + Math.tan(clamp(sunBearing, -1.2, 1.2)) * VIEW.focal;
  const sunY = VIEW.horizonY - 120 - camera.pitch * 420 + camera.roll * (sunX - VIEW.width / 2) * 0.4;
  if (Math.abs(sunBearing) < 1.25) {
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 230);
    glow.addColorStop(0, 'rgba(255,240,200,0.95)');
    glow.addColorStop(0.18, 'rgba(255,209,102,0.65)');
    glow.addColorStop(1, 'rgba(255,160,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 240, sunY - 240, 480, 480);
    ctx.beginPath();
    ctx.arc(sunX, sunY, 42, 0, Math.PI * 2);
    ctx.fillStyle = '#fff3c4';
    ctx.fill();
  }
  // Distant crown silhouettes on the horizon.
  ctx.save();
  ctx.fillStyle = 'rgba(74,84,120,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.horizonY + 26);
  for (let x = 0; x <= VIEW.width; x += 64) {
    const bearing = camera.heading + (x - VIEW.width / 2) / VIEW.focal;
    const peak = 46 + Math.abs(Math.sin(bearing * 3.1)) * 92 + Math.sin(bearing * 7.7) * 18;
    ctx.lineTo(x, VIEW.horizonY + 18 - peak - camera.pitch * 300);
  }
  ctx.lineTo(VIEW.width, VIEW.horizonY + 30);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  void plane;
}

function drawTerrain(ctx, camera, plane) {
  const step = COAST.gridStep;
  const half = COAST.gridHalf;
  const centreX = Math.round(plane.x / step) * step;
  const centreZ = Math.round(plane.z / step) * step;
  const cells = [];
  for (let gz = -half; gz < half; gz += 1) {
    for (let gx = -half; gx < half; gx += 1) {
      const x = centreX + gx * step;
      const z = centreZ + gz * step;
      const corners = [
        [x, z], [x + step, z], [x + step, z + step], [x, z + step],
      ].map(([wx, wz]) => {
        const h = Math.max(0, terrainHeight(wx, wz));
        return { wx, wz, h, point: project(camera, wx, h, wz) };
      });
      if (corners.some((c) => !c.point)) continue;
      const depth = corners.reduce((sum, c) => sum + c.point.depth, 0) / 4;
      if (depth > COAST.farClip) continue;
      const avgH = corners.reduce((sum, c) => sum + c.h, 0) / 4;
      const slope = Math.max(...corners.map((c) => c.h)) - Math.min(...corners.map((c) => c.h));
      cells.push({ corners, depth, avgH, slope: slope / step, gx, gz });
    }
  }
  cells.sort((a, b) => b.depth - a.depth);
  for (const cell of cells) {
    const sparkle = Math.abs(Math.sin(cell.gx * 12.9898 + cell.gz * 78.233 + plane.time * 0.7));
    poly(ctx, cell.corners.map((c) => c.point), landColour(cell.avgH, cell.slope, sparkle));
    if (cell.avgH >= 3 && cell.depth < 2600) {
      ctx.strokeStyle = 'rgba(40,60,40,0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
}

function drawRunway(ctx, camera, plane) {
  const field = COAST.airfield;
  const halfW = field.width / 2;
  const halfL = field.length / 2;
  const y = 15;
  const corners = [
    [-halfW, -halfL], [halfW, -halfL], [halfW, halfL], [-halfW, halfL],
  ].map(([dx, dz]) => project(camera, field.x + dx, y, field.z + dz));
  if (corners.some((p) => !p)) return;
  poly(ctx, corners, '#3c414d');
  ctx.strokeStyle = '#f7e3bd';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Threshold bars and centreline dashes.
  for (let i = -4; i <= 4; i += 1) {
    const z = i * 105;
    const a = project(camera, field.x - 3, y + 0.4, field.z + z - 26);
    const b = project(camera, field.x + 3, y + 0.4, field.z + z + 26);
    if (a && b) {
      ctx.strokeStyle = 'rgba(255,248,234,0.92)';
      ctx.lineWidth = Math.max(1, a.scale * 5);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
  for (const endZ of [-halfL + 34, halfL - 34]) {
    for (let i = -2; i <= 2; i += 1) {
      const a = project(camera, field.x + i * 11 - 3, y + 0.4, field.z + endZ - 20);
      const b = project(camera, field.x + i * 11 + 3, y + 0.4, field.z + endZ + 20);
      if (a && b) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1, a.scale * 4);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
  }
  // Edge lamps, amber and lit, guiding the landing.
  for (let i = -5; i <= 5; i += 1) {
    for (const side of [-1, 1]) {
      const p = project(camera, field.x + side * (halfW + 7), y + 3, field.z + i * 96);
      if (!p || p.depth > 4200) continue;
      ctx.save();
      ctx.fillStyle = COLOURS.amber;
      ctx.shadowColor = COLOURS.amber;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.6, p.scale * 2.4), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  // Hangars and the little tower beside the strip.
  drawBuilding(ctx, camera, 150, 14, -260, 90, 34, 130, '#b5533c', '#7c3524');
  drawBuilding(ctx, camera, 170, 14, 40, 80, 28, 110, '#d9a05b', '#96682f');
  drawBuilding(ctx, camera, -150, 14, 180, 34, 74, 34, '#efe3c8', '#3f6d8e');
  void plane;
}

function drawBuilding(ctx, camera, x, baseY, z, w, h, d, wall, roof) {
  const top = baseY + h;
  const faces = [
    { pts: [[x - w / 2, top, z - d / 2], [x + w / 2, top, z - d / 2], [x + w / 2, baseY, z - d / 2], [x - w / 2, baseY, z - d / 2]], fill: wall },
    { pts: [[x + w / 2, top, z - d / 2], [x + w / 2, top, z + d / 2], [x + w / 2, baseY, z + d / 2], [x + w / 2, baseY, z - d / 2]], fill: shade(wall, -28) },
    { pts: [[x - w / 2, top, z - d / 2], [x, top + h * 0.45, z], [x + w / 2, top, z - d / 2]], fill: roof },
    { pts: [[x - w / 2, top, z + d / 2], [x + w / 2, top, z + d / 2], [x, top + h * 0.45, z]], fill: shade(roof, 18) },
    { pts: [[x - w / 2, top, z - d / 2], [x - w / 2, top, z + d / 2], [x, top + h * 0.45, z]], fill: shade(roof, -12) },
    { pts: [[x + w / 2, top, z - d / 2], [x, top + h * 0.45, z], [x + w / 2, top, z + d / 2]], fill: shade(roof, 30) },
  ];
  const drawn = faces.map((face) => ({
    fill: face.fill,
    points: face.pts.map(([px, py, pz]) => project(camera, px, py, pz)),
  })).filter((face) => face.points.every(Boolean));
  drawn.sort((a, b) => avgDepth(b.points) - avgDepth(a.points));
  for (const face of drawn) poly(ctx, face.points, face.fill);
  // Lit windows.
  const win = project(camera, x, baseY + h * 0.45, z - d / 2 - 1);
  if (win && win.depth < 2600) {
    ctx.fillStyle = 'rgba(255,209,102,0.95)';
    const s = Math.max(1.5, win.scale * 5);
    ctx.fillRect(win.x - s * 1.6, win.y - s / 2, s, s);
    ctx.fillRect(win.x + s * 0.6, win.y - s / 2, s, s);
  }
}

function avgDepth(points) {
  return points.reduce((sum, p) => sum + p.depth, 0) / points.length;
}

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp((n >> 16) + amount, 0, 255);
  const g = clamp(((n >> 8) & 255) + amount, 0, 255);
  const b = clamp((n & 255) + amount, 0, 255);
  return `rgb(${r},${g},${b})`;
}

function drawTownsAndTrees(ctx, camera, plane) {
  const items = [];
  for (const town of TOWNS) {
    for (let i = 0; i < town.houses; i += 1) {
      const a = i * 2.39996;
      const r = 40 + (i % 7) * 46;
      const x = town.x + Math.cos(a) * r;
      const z = town.z + Math.sin(a) * r;
      items.push({ kind: 'house', x, z, y: Math.max(4, terrainHeight(x, z)), seed: i });
    }
  }
  for (const tree of TREES) items.push({ kind: 'tree', ...tree });
  const near = items
    .map((item) => ({ item, point: project(camera, item.x, item.y, item.z) }))
    .filter((entry) => entry.point && entry.point.depth < 5200)
    .sort((a, b) => b.point.depth - a.point.depth);
  for (const { item, point } of near) {
    if (item.kind === 'tree') {
      const h = item.size * point.scale;
      if (h < 2) continue;
      ctx.fillStyle = item.tone > 0.5 ? '#2f6b3c' : '#3c7f47';
      ctx.beginPath();
      ctx.moveTo(point.x, point.y - h);
      ctx.lineTo(point.x - h * 0.32, point.y);
      ctx.lineTo(point.x + h * 0.32, point.y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5a4632';
      ctx.fillRect(point.x - Math.max(1, h * 0.05), point.y - h * 0.18, Math.max(2, h * 0.1), h * 0.18);
    } else {
      const w = Math.max(3, 26 * point.scale);
      const h = Math.max(3, 17 * point.scale);
      ctx.fillStyle = ['#f2e2c4', '#e8b48a', '#d98f6a', '#efe3c8'][item.seed % 4];
      ctx.fillRect(point.x - w / 2, point.y - h, w, h);
      ctx.fillStyle = ['#b5533c', '#8a4b2a', '#3f6d8e'][item.seed % 3];
      ctx.beginPath();
      ctx.moveTo(point.x - w * 0.62, point.y - h);
      ctx.lineTo(point.x, point.y - h * 1.55);
      ctx.lineTo(point.x + w * 0.62, point.y - h);
      ctx.closePath();
      ctx.fill();
      if (point.depth < 2400) {
        ctx.fillStyle = 'rgba(255,209,102,0.95)';
        ctx.fillRect(point.x - w * 0.22, point.y - h * 0.62, Math.max(1.5, w * 0.16), Math.max(1.5, h * 0.24));
      }
    }
  }
  void plane;
}

function drawLighthouseAndTurbines(ctx, camera, plane) {
  const baseY = Math.max(4, terrainHeight(LIGHTHOUSE.x, LIGHTHOUSE.z));
  const base = project(camera, LIGHTHOUSE.x, baseY, LIGHTHOUSE.z);
  const top = project(camera, LIGHTHOUSE.x, baseY + 92, LIGHTHOUSE.z);
  if (base && top && base.depth < 7000) {
    const w = Math.max(3, base.scale * 15);
    for (let i = 0; i < 5; i += 1) {
      const y0 = lerp(base.y, top.y, i / 5);
      const y1 = lerp(base.y, top.y, (i + 1) / 5);
      ctx.fillStyle = i % 2 ? '#f7e3bd' : '#d94f3d';
      ctx.beginPath();
      ctx.moveTo(base.x - w * (1 - i * 0.09), y0);
      ctx.lineTo(base.x + w * (1 - i * 0.09), y0);
      ctx.lineTo(top.x + w * (1 - (i + 1) * 0.09), y1);
      ctx.lineTo(top.x - w * (1 - (i + 1) * 0.09), y1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.save();
    ctx.fillStyle = COLOURS.gold;
    ctx.shadowColor = COLOURS.gold;
    ctx.shadowBlur = 26;
    ctx.beginPath();
    ctx.arc(top.x, top.y - 6, Math.max(3, top.scale * 7), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.16;
    ctx.beginPath();
    ctx.moveTo(top.x, top.y - 6);
    const sweep = plane.time * 0.7;
    ctx.lineTo(top.x + Math.cos(sweep) * 340, top.y - 6 + Math.sin(sweep) * 70);
    ctx.lineTo(top.x + Math.cos(sweep) * 340, top.y + 34 + Math.sin(sweep) * 70);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  for (const turbine of TURBINES) {
    const y = Math.max(6, terrainHeight(turbine.x, turbine.z));
    const foot = project(camera, turbine.x, y, turbine.z);
    const hub = project(camera, turbine.x, y + 96, turbine.z);
    if (!foot || !hub || foot.depth > 6500) continue;
    ctx.strokeStyle = '#eef3f6';
    ctx.lineWidth = Math.max(1.5, foot.scale * 4);
    ctx.beginPath();
    ctx.moveTo(foot.x, foot.y);
    ctx.lineTo(hub.x, hub.y);
    ctx.stroke();
    const blade = Math.max(6, hub.scale * 44);
    ctx.lineWidth = Math.max(1.2, hub.scale * 3);
    for (let i = 0; i < 3; i += 1) {
      const a = plane.time * 1.4 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.moveTo(hub.x, hub.y);
      ctx.lineTo(hub.x + Math.cos(a) * blade, hub.y + Math.sin(a) * blade);
      ctx.stroke();
    }
  }
}

function drawBoatsAndClouds(ctx, camera, plane) {
  for (const boat of BOATS) {
    const p = project(camera, boat.x, 3, boat.z);
    if (!p || p.depth > 6000) continue;
    const w = Math.max(4, p.scale * 54);
    ctx.fillStyle = '#f2e2c4';
    ctx.beginPath();
    ctx.moveTo(p.x - w / 2, p.y);
    ctx.lineTo(p.x + w / 2, p.y);
    ctx.lineTo(p.x + w * 0.32, p.y + w * 0.16);
    ctx.lineTo(p.x - w * 0.32, p.y + w * 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - w * 0.85);
    ctx.lineTo(p.x, p.y);
    ctx.lineTo(p.x + w * 0.42, p.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = Math.max(1, p.scale * 2);
    ctx.beginPath();
    ctx.moveTo(p.x - w * 0.7, p.y + w * 0.2);
    ctx.lineTo(p.x + w * 0.7, p.y + w * 0.2);
    ctx.stroke();
  }
  const clouds = CLOUDS
    .map((cloud) => ({ cloud, point: project(camera, cloud.x, cloud.y, cloud.z) }))
    .filter((entry) => entry.point && entry.point.depth < 11000)
    .sort((a, b) => b.point.depth - a.point.depth);
  for (const { cloud, point } of clouds) {
    const w = cloud.size * point.scale;
    if (w < 14) continue;
    ctx.save();
    ctx.globalAlpha = 0.82;
    for (let i = 0; i < 5; i += 1) {
      const offset = (i - 2) * w * 0.24;
      const r = w * (0.2 + 0.07 * Math.sin(i * 2.1 + cloud.puff * 5));
      const grad = ctx.createRadialGradient(
        point.x + offset, point.y - r * 0.4, r * 0.1,
        point.x + offset, point.y, r,
      );
      grad.addColorStop(0, 'rgba(255,248,238,0.95)');
      grad.addColorStop(0.72, 'rgba(255,214,178,0.75)');
      grad.addColorStop(1, 'rgba(255,190,160,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(point.x + offset, point.y, r * 1.35, r * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  void plane;
}

function drawRingsAndTarget(ctx, camera, plane, sortie) {
  RINGS.forEach((ring, index) => {
    const passed = index < sortie.ringIndex;
    const active = sortie.phase === 'rings' && index === sortie.ringIndex;
    const points = [];
    for (let i = 0; i < 30; i += 1) {
      const a = (i / 30) * Math.PI * 2;
      const p = project(
        camera,
        ring.x + Math.cos(a) * ring.radius,
        ring.y + Math.sin(a) * ring.radius,
        ring.z,
      );
      if (!p) return;
      points.push(p);
    }
    const depth = avgDepth(points);
    if (depth > 8000) return;
    ctx.save();
    ctx.strokeStyle = passed ? 'rgba(139,226,139,0.75)'
      : active ? COLOURS.gold : 'rgba(127,231,220,0.55)';
    ctx.lineWidth = clamp(520 / depth, 2, active ? 13 : 8);
    ctx.shadowColor = active ? COLOURS.gold : COLOURS.cyan;
    ctx.shadowBlur = active ? 22 : 8;
    ctx.beginPath();
    points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.stroke();
    // Pennant flags around the active gate.
    if (active) {
      for (let i = 0; i < 8; i += 1) {
        const p = points[Math.floor((i / 8) * points.length)];
        ctx.fillStyle = i % 2 ? COLOURS.coral : COLOURS.paper;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + 16, p.y + 6);
        ctx.lineTo(p.x, p.y + 13);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  });
  // Cargo drop zone: coral rings painted on the ground with a beacon.
  const target = CARGO_TARGET;
  for (const radius of [target.radius, target.radius * 0.62, target.radius * 0.3]) {
    const points = [];
    for (let i = 0; i < 28; i += 1) {
      const a = (i / 28) * Math.PI * 2;
      const p = project(camera, target.x + Math.cos(a) * radius, target.y + 2, target.z + Math.sin(a) * radius);
      if (!p) return;
      points.push(p);
    }
    ctx.save();
    ctx.strokeStyle = sortie.phase === 'cargo' ? COLOURS.coral : 'rgba(255,122,89,0.5)';
    ctx.lineWidth = clamp(420 / avgDepth(points), 2, 9);
    ctx.beginPath();
    points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
  if (sortie.phase === 'cargo') {
    const base = project(camera, target.x, target.y, target.z);
    const top = project(camera, target.x, target.y + 340, target.z);
    if (base && top) {
      ctx.save();
      ctx.globalAlpha = 0.28 + Math.sin(plane.time * 4) * 0.1;
      ctx.strokeStyle = COLOURS.coral;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(base.x, base.y);
      ctx.lineTo(top.x, top.y);
      ctx.stroke();
      ctx.restore();
    }
  }
  // Falling parcel with its parachute.
  const cargo = sortie.cargo;
  if (cargo.dropped) {
    const p = project(camera, cargo.x, cargo.y, cargo.z);
    if (p) {
      const s = clamp(p.scale * 16, 4, 42);
      ctx.save();
      ctx.fillStyle = COLOURS.coral;
      ctx.beginPath();
      ctx.arc(p.x, p.y - s, s, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,243,216,0.9)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(p.x - s, p.y - s);
      ctx.lineTo(p.x, p.y);
      ctx.moveTo(p.x + s, p.y - s);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.fillStyle = '#a9743f';
      ctx.fillRect(p.x - s * 0.42, p.y, s * 0.84, s * 0.72);
      ctx.restore();
    }
  }
}

function drawObjectiveArrow(ctx, camera, plane, sortie) {
  const objective = currentObjective(sortie);
  const p = project(camera, objective.x, objective.y, objective.z);
  ctx.save();
  if (p && p.depth > 60 && p.x > -80 && p.x < VIEW.width + 80 && p.y > -60 && p.y < VIEW.height + 60) {
    const bob = Math.sin(plane.time * 3.2) * 7;
    ctx.fillStyle = COLOURS.gold;
    ctx.shadowColor = COLOURS.gold;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 54 + bob);
    ctx.lineTo(p.x - 15, p.y - 82 + bob);
    ctx.lineTo(p.x + 15, p.y - 82 + bob);
    ctx.closePath();
    ctx.fill();
  } else {
    const bearing = Math.atan2(objective.x - plane.x, objective.z - plane.z);
    const relative = wrapAngle(bearing - plane.heading);
    const x = VIEW.width / 2 + clamp(relative, -1.2, 1.2) * 430;
    ctx.translate(x, 138);
    ctx.rotate(clamp(relative, -1.4, 1.4));
    ctx.fillStyle = COLOURS.gold;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(13, 12);
    ctx.lineTo(0, 5);
    ctx.lineTo(-13, 12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawShadow(ctx, camera, plane) {
  const groundY = Math.max(0, terrainHeight(plane.x, plane.z));
  const p = project(camera, plane.x + 26, groundY + 1, plane.z + 18);
  if (!p || plane.y - groundY > 700) return;
  ctx.save();
  ctx.globalAlpha = clamp(0.42 - (plane.y - groundY) / 1800, 0.08, 0.42);
  ctx.fillStyle = '#12202e';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, Math.max(8, p.scale * 95), Math.max(3, p.scale * 22), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawScene(ctx, plane, sortie, cockpit, shake) {
  const camera = makeCamera(plane, cockpit);
  ctx.save();
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }
  drawSky(ctx, camera, plane);
  drawTerrain(ctx, camera, plane);
  drawRunway(ctx, camera, plane);
  drawTownsAndTrees(ctx, camera, plane);
  drawLighthouseAndTurbines(ctx, camera, plane);
  drawBoatsAndClouds(ctx, camera, plane);
  drawShadow(ctx, camera, plane);
  drawRingsAndTarget(ctx, camera, plane, sortie);
  drawObjectiveArrow(ctx, camera, plane, sortie);
  ctx.restore();
  if (cockpit) {
    drawCockpitNose(ctx, plane);
  } else {
    const bob = Math.sin(plane.time * 2.1) * 4;
    drawAircraft(ctx, plane, VIEW.width / 2, 472 + bob - plane.pitch * 46, 1.06);
  }
  // Speed streaks at the frame edges when she is really moving.
  if (plane.speed > 68) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i += 1) {
      const side = i % 2 ? 1 : -1;
      const y = 90 + ((i * 67 + plane.time * 620) % 520);
      const x = side > 0 ? VIEW.width - 30 - (i % 4) * 26 : 30 + (i % 4) * 26;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - side * 46, y + 12);
      ctx.stroke();
    }
    ctx.restore();
  }
}
