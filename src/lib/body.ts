/** The 33 MediaPipe pose points. y grows downwards. */
export interface Point {
  x: number;
  y: number;
  z: number;
  visibility: number;
}
export type Body = Point[];

export const J = {
  nose: 0, lEar: 7, rEar: 8, lShoulder: 11, rShoulder: 12, lElbow: 13, rElbow: 14, lWrist: 15, rWrist: 16,
  lHip: 23, rHip: 24, lKnee: 25, rKnee: 26, lAnkle: 27, rAnkle: 28, lHeel: 29, rHeel: 30, lToe: 31, rToe: 32,
} as const;

export const BONES: [number, number][] = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32],
];

export type Side = "l" | "r";
export type Joint = "Shoulder" | "Elbow" | "Wrist" | "Hip" | "Knee" | "Ankle";
export const at = (b: Body, side: Side, joint: Joint): Point => b[J[`${side}${joint}`]]!;

/** Angle at b, in degrees, using all three dimensions so the camera does not have to be exactly side-on. */
export function angle(a: Point, b: Point, c: Point): number {
  const u = [a.x - b.x, a.y - b.y, a.z - b.z] as const;
  const v = [c.x - b.x, c.y - b.y, c.z - b.z] as const;
  const dot = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const size = Math.hypot(...u) * Math.hypot(...v);
  return size ? (Math.acos(Math.max(-1, Math.min(1, dot / size))) * 180) / Math.PI : 0;
}

/** How far the line from low to high is tilted away from straight up, in degrees. */
export function tilt(low: Point, high: Point): number {
  return (Math.atan2(Math.hypot(high.x - low.x, high.z - low.z), low.y - high.y) * 180) / Math.PI;
}

export const mid = (a: Point, b: Point): Point => ({
  x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, visibility: Math.min(a.visibility, b.visibility),
});

/** The side of the body the camera sees better. */
export function betterSide(b: Body, joints: Joint[]): Side {
  const score = (s: Side) => Math.min(...joints.map((j) => at(b, s, j).visibility));
  return score("l") >= score("r") ? "l" : "r";
}
