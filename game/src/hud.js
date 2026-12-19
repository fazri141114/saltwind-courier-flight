// Lit instruments: compass tape, altitude/speed/heading chips, round
// gauges, an artificial horizon, a coast chart and the mission card.
import { clamp, headingDegrees, COLOURS, VIEW } from './config.js';
import { ISLANDS, RINGS, CARGO_TARGET } from './world.js';
import { currentObjective } from './missions.js';

export function chip(ctx, x, y, label, value, colour) {
  ctx.save();
  ctx.fillStyle = COLOURS.panel;
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, 132, 52, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLOURS.amber;
  ctx.font = '700 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 12, y + 20);
  ctx.fillStyle = colour || COLOURS.paper;
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText(value, x + 12, y + 45);
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function gauge(ctx, x, y, r, label, fraction, text, colour) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#101827';
  ctx.fill();
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i <= 10; i += 1) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = i % 5 === 0 ? COLOURS.paper : 'rgba(255,243,216,0.45)';
    ctx.lineWidth = i % 5 === 0 ? 2.5 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9));
    ctx.lineTo(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3));
    ctx.stroke();
  }
  const needle = Math.PI * 0.75 + clamp(fraction, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = colour;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(needle) * (r - 12), y + Math.sin(needle) * (r - 12));
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, Math.PI * 2);
  ctx.fillStyle = COLOURS.gold;
  ctx.fill();
  ctx.fillStyle = COLOURS.amber;
  ctx.font = '700 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x, y + r - 16);
  ctx.fillStyle = COLOURS.paper;
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText(text, x, y + r + 16);
  ctx.restore();
}

function artificialHorizon(ctx, plane, x, y, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(x, y);
  ctx.rotate(-plane.roll);
  const pitchShift = plane.pitch * r * 1.15;
  ctx.fillStyle = '#3f7fbf';
  ctx.fillRect(-r * 1.6, -r * 1.6 + pitchShift, r * 3.2, r * 1.6);
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(-r * 1.6, pitchShift, r * 3.2, r * 1.6);
  ctx.strokeStyle = COLOURS.paper;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-r * 1.6, pitchShift);
  ctx.lineTo(r * 1.6, pitchShift);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = COLOURS.gold;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 34, y);
  ctx.lineTo(x - 10, y);
  ctx.lineTo(x, y + 7);
  ctx.lineTo(x + 10, y);
  ctx.lineTo(x + 34, y);
  ctx.stroke();
  ctx.fillStyle = COLOURS.amber;
  ctx.font = '700 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('ATTITUDE', x, y + r + 16);
  ctx.restore();
}

function compassTape(ctx, plane) {
  const cx = VIEW.width / 2;
  const y = 18;
  ctx.save();
  ctx.fillStyle = COLOURS.panel;
  ctx.strokeStyle = COLOURS.panelEdge;
  roundRect(ctx, cx - 230, y, 460, 46, 12);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.rect(cx - 220, y + 4, 440, 38);
  ctx.clip();
  const deg = headingDegrees(plane.heading);
  ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 15) {
    const value = ((deg + d) % 360 + 360) % 360;
    const x = cx + d * 3.4;
    const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
    ctx.fillStyle = names[value] ? COLOURS.gold : 'rgba(255,243,216,0.65)';
    ctx.font = names[value] ? '700 19px Georgia, serif' : '13px Georgia, serif';
    ctx.fillText(names[value] || String(value), x, y + 30);
    ctx.fillRect(x - 1, y + 36, 2, 6);
  }
  ctx.restore();
  ctx.save();
  ctx.fillStyle = COLOURS.coral;
  ctx.beginPath();
  ctx.moveTo(cx - 8, y + 46);
  ctx.lineTo(cx + 8, y + 46);
  ctx.lineTo(cx, y + 58);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function coastChart(ctx, plane, sortie) {
  const x = 22;
  const y = 452;
  const w = 196;
  const h = 196;
  const scale = w / 13000;
  const toMap = (wx, wz) => [x + w / 2 + wx * scale, y + h / 2 - wz * scale];
  ctx.save();
  ctx.fillStyle = 'rgba(16,42,66,0.86)';
  ctx.strokeStyle = COLOURS.panelEdge;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  roundRect(ctx, x, y, w, h, 14);
  ctx.clip();
  for (const isle of ISLANDS) {
    const [mx, my] = toMap(isle.x, isle.z);
    ctx.beginPath();
    ctx.ellipse(mx, my, isle.radius * scale, isle.radius * scale * 0.82, 0.4, 0, Math.PI * 2);
    ctx.fillStyle = '#7fae62';
    ctx.fill();
    ctx.strokeStyle = '#e8cf9a';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(127,231,220,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  RINGS.forEach((ring, i) => {
    const [mx, my] = toMap(ring.x, ring.z);
    if (i === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
  });
  ctx.stroke();
  const [tx, ty] = toMap(CARGO_TARGET.x, CARGO_TARGET.z);
  ctx.strokeStyle = COLOURS.coral;
  ctx.beginPath();
  ctx.arc(tx, ty, 9, 0, Math.PI * 2);
  ctx.stroke();
  const [px, py] = toMap(plane.x, plane.z);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(plane.heading);
  ctx.fillStyle = COLOURS.gold;
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(7, 8);
  ctx.lineTo(0, 4);
  ctx.lineTo(-7, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();
  ctx.save();
  ctx.fillStyle = COLOURS.amber;
  ctx.font = '700 12px Georgia, serif';
  ctx.fillText('EMBER COAST CHART', x + 14, y + 20);
  ctx.restore();
  void sortie;
}

export function drawHud(ctx, plane, sortie) {
  const altitudeFt = Math.max(0, Math.round(plane.y * 3.281));
  const speedKt = Math.round(plane.speed * 1.944);
  chip(ctx, 22, 18, 'ALTITUDE', `${altitudeFt} ft`, COLOURS.cyan);
  chip(ctx, 166, 18, 'SPEED', `${speedKt} kt`, plane.stalled ? COLOURS.bad : COLOURS.paper);
  chip(ctx, VIEW.width - 154, 18, 'HEADING', `${String(headingDegrees(plane.heading)).padStart(3, '0')}°`, COLOURS.gold);
  chip(ctx, VIEW.width - 298, 18, 'CLIMB', `${plane.verticalSpeed >= 0 ? '+' : ''}${Math.round(plane.verticalSpeed * 197)}`, COLOURS.paper);
  compassTape(ctx, plane);

  // Objective ribbon under the compass.
  const objective = currentObjective(sortie);
  const dist = Math.hypot(objective.x - plane.x, objective.y - plane.y, objective.z - plane.z);
  ctx.save();
  ctx.fillStyle = COLOURS.panel;
  ctx.strokeStyle = COLOURS.panelEdge;
  roundRect(ctx, VIEW.width / 2 - 190, 76, 380, 38, 19);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLOURS.paper;
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'center';
  const distText = dist >= 1000 ? `${(dist / 1000).toFixed(1)} km` : `${Math.round(dist)} m`;
  ctx.fillText(`◆ ${objective.label} · ${distText} · SCORE ${sortie.score}`, VIEW.width / 2, 101);
  ctx.restore();

  // Instrument panel along the bottom, lamps lit.
  ctx.save();
  ctx.fillStyle = COLOURS.panel;
  ctx.strokeStyle = COLOURS.panelEdge;
  roundRect(ctx, 238, 592, 804, 118, 18);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  artificialHorizon(ctx, plane, 330, 646, 42);
  gauge(ctx, 462, 646, 42, 'AIRSPEED', plane.speed / 100, `${speedKt} kt`, COLOURS.cyan);
  gauge(ctx, 594, 646, 42, 'ALTIMETER', (plane.y % 1000) / 1000, `${altitudeFt} ft`, COLOURS.paper);
  gauge(ctx, 726, 646, 42, 'FUEL', plane.fuel / 100, `${Math.round(plane.fuel)}%`,
    plane.fuel < 22 ? COLOURS.bad : COLOURS.gold);
  gauge(ctx, 858, 646, 42, 'HULL', plane.hull / 100, `${Math.round(plane.hull)}%`,
    plane.hull < 35 ? COLOURS.bad : COLOURS.good);
  // Throttle lever.
  ctx.save();
  ctx.fillStyle = 'rgba(255,243,216,0.18)';
  roundRect(ctx, 936, 612, 22, 78, 10);
  ctx.fill();
  ctx.fillStyle = COLOURS.coral;
  const leverY = 612 + (1 - plane.throttle) * 62;
  roundRect(ctx, 930, leverY, 34, 16, 7);
  ctx.fill();
  ctx.fillStyle = COLOURS.amber;
  ctx.font = '700 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('THR', 947, 706);
  ctx.restore();

  coastChart(ctx, plane, sortie);

  // Mission card, top right under the chips.
  ctx.save();
  ctx.fillStyle = COLOURS.panel;
  ctx.strokeStyle = COLOURS.panelEdge;
  roundRect(ctx, VIEW.width - 330, 82, 308, 104, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLOURS.gold;
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText('COURIER SORTIE', VIEW.width - 312, 108);
  ctx.fillStyle = COLOURS.paper;
  ctx.font = '16px Georgia, serif';
  const phaseText = sortie.phase === 'rings'
    ? `Thread ring gates ${sortie.ringIndex}/${RINGS.length}`
    : sortie.phase === 'cargo' ? 'Drop the parcel on the coral mark (Space)'
      : sortie.phase === 'land' ? 'Land gently on the home runway' : 'Sortie complete';
  ctx.fillText(phaseText, VIEW.width - 312, 134);
  ctx.fillStyle = 'rgba(255,243,216,0.8)';
  ctx.font = '14px Georgia, serif';
  ctx.fillText(`Clock ${Math.floor(sortie.clock / 60)}:${String(Math.floor(sortie.clock % 60)).padStart(2, '0')} · Fuel and hull decide the bonus`, VIEW.width - 312, 158);
  ctx.restore();

  if (plane.stalled) {
    ctx.save();
    ctx.fillStyle = 'rgba(180,20,20,0.88)';
    roundRect(ctx, VIEW.width / 2 - 150, 150, 300, 44, 12);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '700 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('STALL — NOSE DOWN, POWER UP', VIEW.width / 2, 179);
    ctx.restore();
  }
  if (sortie.messageTime > 0 && sortie.message) {
    ctx.save();
    ctx.fillStyle = 'rgba(13,20,32,0.78)';
    roundRect(ctx, VIEW.width / 2 - 360, 540, 720, 40, 20);
    ctx.fill();
    ctx.fillStyle = COLOURS.paper;
    ctx.font = '17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(sortie.message, VIEW.width / 2, 566);
    ctx.restore();
  }
}

export function drawTitle(ctx, plane, sortie) {
  drawHud(ctx, plane, sortie);
  ctx.save();
  ctx.fillStyle = 'rgba(10,16,28,0.42)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.gold;
  ctx.font = '700 26px Georgia, serif';
  ctx.fillText('THE EMBER COAST MAIL RUN', VIEW.width / 2, 150);
  ctx.fillStyle = COLOURS.paper;
  ctx.font = '700 84px Georgia, serif';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 14;
  ctx.fillText('Saltwind Courier', VIEW.width / 2, 238);
  ctx.shadowBlur = 0;
  ctx.font = '21px Georgia, serif';
  ctx.fillText('Thread the ring gates, drop the parcel at Shoal Town,', VIEW.width / 2, 284);
  ctx.fillText('and bring the kitewing home before the fuel runs dry.', VIEW.width / 2, 312);
  ctx.fillStyle = COLOURS.panel;
  ctx.strokeStyle = COLOURS.panelEdge;
  roundRect(ctx, VIEW.width / 2 - 330, 344, 660, 128, 16);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLOURS.paper;
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Shift / E throttle up · Ctrl / Q throttle down', VIEW.width / 2, 380);
  ctx.fillText('Arrows or WASD pitch and bank · mouse steers too', VIEW.width / 2, 408);
  ctx.fillText('F flaps · B brake · Space drop parcel · C camera · M mute', VIEW.width / 2, 436);
  ctx.fillStyle = COLOURS.coral;
  roundRect(ctx, VIEW.width / 2 - 170, 492, 340, 54, 27);
  ctx.fill();
  ctx.fillStyle = '#fff8ea';
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText('ENTER — TAKE OFF', VIEW.width / 2, 527);
  ctx.restore();
}

export function drawEndCard(ctx, plane, sortie) {
  drawHud(ctx, plane, sortie);
  ctx.save();
  ctx.fillStyle = 'rgba(10,16,28,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = COLOURS.panel;
  ctx.strokeStyle = COLOURS.panelEdge;
  roundRect(ctx, VIEW.width / 2 - 380, 196, 760, 300, 20);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.gold;
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText(sortie.phase === 'land' || sortie.score > 900 ? 'SORTIE COMPLETE' : 'SORTIE OVER', VIEW.width / 2, 262);
  ctx.fillStyle = COLOURS.paper;
  ctx.font = '700 64px Georgia, serif';
  ctx.fillText(`${sortie.score} points`, VIEW.width / 2, 338);
  ctx.font = '19px Georgia, serif';
  const words = sortie.outcome.split(' ');
  let line = '';
  let y = 384;
  for (const word of words) {
    if ((line + word).length > 58) { ctx.fillText(line, VIEW.width / 2, y); y += 28; line = ''; }
    line += `${word} `;
  }
  if (line) ctx.fillText(line, VIEW.width / 2, y);
  ctx.fillStyle = COLOURS.cyan;
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText('Press R to fly the mail run again', VIEW.width / 2, 468);
  ctx.restore();
}
