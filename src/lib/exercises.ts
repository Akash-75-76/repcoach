import { angle, at, betterSide, tilt, type Body, type Joint, type Side } from "./body";

export interface Check {
  id: string;
  /** Said aloud during the set. */
  say: string;
  /** Written in the report. */
  label: string;
  /** Only looked at while the rep is at least this deep (0 to 1). */
  from?: number;
  bad(b: Body, side: Side): boolean;
}

export interface Exercise {
  id: string;
  name: string;
  camera: string;
  needs: Joint[];
  /** Joint angle between reps, and at the hardest point of the rep. */
  rest: number;
  work: number;
  /** Turned around before reaching `work`, but got at least this far (0 to 1): a half rep. */
  tooShort: string;
  measure(b: Body, side: Side): number;
  checks: Check[];
}

const joint = (b: Body, s: Side, a: Joint, m: Joint, c: Joint) => angle(at(b, s, a), at(b, s, m), at(b, s, c));
const seen = (b: Body, s: Side, js: Joint[]) => js.every((j) => at(b, s, j).visibility > 0.5);

/** Uses both sides when both are visible, otherwise the visible one. */
function both(b: Body, side: Side, js: [Joint, Joint, Joint], join: (x: number, y: number) => number) {
  if (seen(b, "l", js) && seen(b, "r", js)) return join(joint(b, "l", ...js), joint(b, "r", ...js));
  return joint(b, side, ...js);
}
const average = (x: number, y: number) => (x + y) / 2;

export const EXERCISES: Exercise[] = [
  {
    id: "squat", name: "Squat", camera: "Stand side-on, whole body in view",
    needs: ["Shoulder", "Hip", "Knee", "Ankle"], rest: 160, work: 100, tooShort: "Go a little lower",
    measure: (b, s) => both(b, s, ["Hip", "Knee", "Ankle"], average),
    checks: [
      { id: "lean", say: "Lift your chest", label: "Leaning too far forward", from: 0.4, bad: (b, s) => tilt(at(b, s, "Hip"), at(b, s, "Shoulder")) > 55 },
    ],
  },
  {
    id: "pushup", name: "Push-up", camera: "Camera at floor level, side-on",
    needs: ["Shoulder", "Elbow", "Wrist", "Hip", "Ankle"], rest: 155, work: 95, tooShort: "Lower your chest more",
    measure: (b, s) => joint(b, s, "Shoulder", "Elbow", "Wrist"),
    checks: [
      { id: "sag", say: "Tighten your core, hips up", label: "Hips sagging", bad: (b, s) => joint(b, s, "Shoulder", "Hip", "Ankle") < 158 && hipSide(b, s) > 0 },
      { id: "pike", say: "Bring your hips down", label: "Hips too high", bad: (b, s) => joint(b, s, "Shoulder", "Hip", "Ankle") < 152 && hipSide(b, s) < 0 },
    ],
  },
  {
    id: "curl", name: "Biceps curl", camera: "Stand side-on or facing the camera",
    needs: ["Shoulder", "Elbow", "Wrist", "Hip"], rest: 150, work: 60, tooShort: "Curl all the way up",
    // The smaller angle, so curling one arm at a time also counts.
    measure: (b, s) => both(b, s, ["Shoulder", "Elbow", "Wrist"], Math.min),
    checks: [
      { id: "swing", say: "Don't swing your body", label: "Swinging the body", bad: (b, s) => tilt(at(b, s, "Hip"), at(b, s, "Shoulder")) > 18 },
      { id: "elbow", say: "Keep your elbow by your side", label: "Elbow moving forward", from: 0.3, bad: (b, s) => joint(b, s, "Hip", "Shoulder", "Elbow") > 42 },
    ],
  },
  {
    id: "press", name: "Shoulder press", camera: "Face the camera, hands start at shoulders",
    needs: ["Shoulder", "Elbow", "Wrist", "Hip", "Knee"], rest: 100, work: 158, tooShort: "Press all the way up",
    measure: (b, s) => both(b, s, ["Shoulder", "Elbow", "Wrist"], average),
    checks: [
      { id: "arch", say: "Don't lean back, squeeze your core", label: "Leaning back", bad: (b, s) => joint(b, s, "Shoulder", "Hip", "Knee") < 157 },
    ],
  },
  {
    id: "lunge", name: "Lunge", camera: "Stand side-on, whole body in view",
    needs: ["Shoulder", "Hip", "Knee", "Ankle"], rest: 155, work: 108, tooShort: "Drop your back knee lower",
    measure: (b, s) => both(b, s, ["Hip", "Knee", "Ankle"], Math.min),
    checks: [
      { id: "lean", say: "Keep your body upright", label: "Leaning forward", from: 0.3, bad: (b, s) => tilt(at(b, s, "Hip"), at(b, s, "Shoulder")) > 28 },
    ],
  },
];

/** Positive when the hip is below the straight line from shoulder to ankle. */
function hipSide(b: Body, s: Side): number {
  const a = at(b, s, "Shoulder"), h = at(b, s, "Hip"), k = at(b, s, "Ankle");
  const t = (h.x - a.x) / (k.x - a.x || 1e-6);
  return h.y - (a.y + (k.y - a.y) * t);
}

export const sideFor = (e: Exercise, b: Body) => betterSide(b, e.needs);
export const visibleEnough = (e: Exercise, b: Body, s: Side) => e.needs.every((j) => at(b, s, j).visibility > 0.5);
