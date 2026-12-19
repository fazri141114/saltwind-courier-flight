// The kitewing herself, drawn in chase view: coral wing, cream fuselage,
// pontoons, a blurred prop and lit navigation lamps.
import { COLOURS } from './config.js';

function shape(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function drawAircraft(ctx, plane, cx, cy, scale) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.roll * 0.82);
  ctx.scale(scale, scale);
  // Propeller blur disc behind the tail of the pusher layout.
  ctx.save();
  ctx.globalAlpha = 0.16 + plane.throttle * 0.2;
  ctx.fillStyle = '#eaf6ff';
  ctx.beginPath();
  ctx.ellipse(0, 6, 16, 74, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const blade = Math.sin(plane.propAngle) * 66;
  ctx.strokeStyle = 'rgba(30,34,44,0.75)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 6 - blade);
  ctx.lineTo(0, 6 + blade);
  ctx.stroke();
  // Tailplane and fin, coral with a cream stripe.
  shape(ctx, [[-86, 34], [86, 34], [64, 52], [-64, 52]], '#d94f3d');
  shape(ctx, [[-7, 8], [7, 8], [10, -52], [-3, -58]], '#d94f3d');
  shape(ctx, [[-3, -58], [10, -52], [8, -34], [-4, -38]], COLOURS.paper);
  // Main wing: long, slightly swept, coral tops with cream tips.
  shape(ctx, [[-252, -6], [-38, -22], [38, -22], [252, -6], [238, 14], [30, 2], [-30, 2], [-238, 14]], '#e85d44');
  shape(ctx, [[-252, -6], [-196, -11], [-192, 8], [-238, 14]], COLOURS.paper);
  shape(ctx, [[252, -6], [196, -11], [192, 8], [238, 14]], COLOURS.paper);
  ctx.strokeStyle = 'rgba(90,30,20,0.45)';
  ctx.lineWidth = 2;
  for (const ribX of [-160, -110, -60, 60, 110, 160]) {
    ctx.beginPath();
    ctx.moveTo(ribX, -16 + Math.abs(ribX) * 0.045);
    ctx.lineTo(ribX, 8 - Math.abs(ribX) * 0.02);
    ctx.stroke();
  }
  // Fuselage, cream with a teal cheatline and a parcel door.
  shape(ctx, [[-30, 46], [-34, -6], [-16, -44], [0, -58], [16, -44], [34, -6], [30, 46], [12, 58], [-12, 58]], '#fff1d6');
  shape(ctx, [[-33, 18], [33, 18], [31, 30], [-31, 30]], '#177e89');
  ctx.fillStyle = 'rgba(23,32,46,0.85)';
  ctx.fillRect(-13, 34, 26, 16);
  ctx.fillStyle = COLOURS.gold;
  ctx.font = '700 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('MAIL', 0, 46);
  // Canopy glass with a sunset glint and the pilot's helmet.
  ctx.beginPath();
  ctx.ellipse(0, -30, 19, 27, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#274b63';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-6, -40, 8, 15, -0.35, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,209,102,0.75)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -22, 9, 0, Math.PI * 2);
  ctx.fillStyle = '#f2c49b';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -26, 9.5, Math.PI, Math.PI * 2);
  ctx.fillStyle = '#8a4b2a';
  ctx.fill();
  // Wing struts down to the pontoons.
  ctx.strokeStyle = '#5a4632';
  ctx.lineWidth = 4;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 24, 22);
    ctx.lineTo(side * 74, 72);
    ctx.moveTo(side * 96, 2);
    ctx.lineTo(side * 74, 72);
    ctx.stroke();
    // Pontoon with a coral nose.
    shape(ctx, [
      [side * 52, 78], [side * 96, 78], [side * 104, 92],
      [side * 92, 104], [side * 58, 104], [side * 46, 90],
    ], '#f7e3bd');
    shape(ctx, [[side * 88, 78], [side * 96, 78], [side * 104, 92], [side * 90, 96]], '#e85d44');
  }
  // Navigation lamps: port red, starboard green, tail white, all lit.
  const blink = (plane.time % 1.2) < 0.75;
  const lamp = (x, y, colour, r) => {
    ctx.save();
    ctx.globalAlpha = blink ? 0.95 : 0.35;
    ctx.fillStyle = colour;
    ctx.shadowColor = colour;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  lamp(-250, 2, '#ff4040', 6);
  lamp(250, 2, '#39ff88', 6);
  lamp(0, 56, '#ffffff', 5);
  ctx.restore();
}

/** Cockpit nose and coaming for the cockpit camera. */
export function drawCockpitNose(ctx, plane) {
  ctx.save();
  ctx.translate(VIEW_CX, 720);
  ctx.rotate(plane.roll * 0.25);
  shape(ctx, [[-330, 0], [-120, -118], [0, -142], [120, -118], [330, 0]], '#20293a');
  shape(ctx, [[-120, -118], [0, -142], [120, -118], [86, -66], [-86, -66]], '#e85d44');
  ctx.fillStyle = 'rgba(255,209,102,0.9)';
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('SALTWIND', 0, -88);
  ctx.restore();
}
const VIEW_CX = 640;
