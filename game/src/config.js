// Shared numbers for Saltwind Courier: the frame, the kitewing, and the coast.
export const VIEW = { width: 1280, height: 720, focal: 760, horizonY: 330 };
export const STEP = 1 / 60;
export const PLANE = {
  stallSpeed: 27,        // m/s, below this the wing stops holding her up
  cruiseSpeed: 58,
  maxSpeed: 96,
  maxThrottle: 1,
  turnRate: 0.62,        // radians of heading per second at full bank
  pitchRate: 0.55,
  rollRate: 2.4,
  maxPitch: 0.62,
  maxRoll: 1.05,
  fuelBurn: 0.55,        // percent per second at full throttle
  tank: 100,
};
export const COAST = {
  waterY: 0,
  gridStep: 170,
  gridHalf: 23,          // cells each way from the aircraft
  farClip: 9000,
  airfield: { x: 0, z: 0, heading: 0, length: 980, width: 64 },
};
export const COLOURS = {
  ink: '#17202e', paper: '#fff3d8', amber: '#ffb347', cyan: '#7fe7dc',
  coral: '#ff7a59', gold: '#ffd166', good: '#8be28b', bad: '#ff5d5d',
  panel: 'rgba(13,20,32,0.82)', panelEdge: 'rgba(255,209,102,0.55)',
};
export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}
export function lerp(a, b, t) { return a + (b - a) * t; }
export function wrapAngle(angle) {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}
export function headingDegrees(heading) {
  const deg = Math.round((heading * 180) / Math.PI) % 360;
  return (deg + 360) % 360;
}
export function compassName(heading) {
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return names[Math.round(headingDegrees(heading) / 45) % 8];
}
export function formatClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
export function distanceLabel(metres) {
  if (metres >= 1000) return `${(metres / 1000).toFixed(1)} km`;
  return `${Math.round(metres)} m`;
}
