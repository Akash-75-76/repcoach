import type { Body, Point } from "./body";
import { J } from "./body";

/**
 * A simple side-view figure that does the exercise. It feeds the same rep counter as the camera,
 * for people who want to see the app work without getting off the chair. Also used by the tests.
 */
type XY = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const from = (p: XY, len: number, deg: number): XY => [p[0] + Math.sin(rad(deg)) * len, p[1] - Math.cos(rad(deg)) * len];
const SHIN = 0.43, THIGH = 0.42, TORSO = 0.5, UPPER = 0.28, FORE = 0.26;

/** Middle joint of a two-part limb between a and b. `bend` picks which way it folds. */
function middle(a: XY, b: XY, la: number, lb: number, bend: 1 | -1): XY {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const d = Math.min(Math.hypot(dx, dy), la + lb - 1e-4);
  const k = (la * la - lb * lb + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, la * la - k * k));
  const ux = dx / Math.hypot(dx, dy), uy = dy / Math.hypot(dx, dy);
  return [a[0] + ux * k - uy * h * bend, a[1] + uy * k + ux * h * bend];
}

interface Figure { ankle: XY; knee: XY; hip: XY; shoulder: XY; elbow: XY; wrist: XY; ankle2?: XY; knee2?: XY }

function figure(id: string, p: number, sloppy: boolean): Figure {
  if (id === "pushup") {
    const h = 0.535 - 0.205 * p;
    const len = SHIN + THIGH + TORSO;
    const e = Math.asin(h / len);
    const on = (d: number, drop = 0): XY => [Math.cos(e) * d, -Math.sin(e) * d + drop];
    const shoulder = on(len);
    const wrist: XY = [shoulder[0], 0];
    const sag = sloppy ? 0.17 : 0;
    return { ankle: [0, 0], knee: on(SHIN, sag * 0.5), hip: on(SHIN + THIGH, sag), shoulder, wrist, elbow: middle(shoulder, wrist, UPPER, FORE, 1) };
  }
  if (id === "squat") {
    const knee = from([0, 0], SHIN, 32 * p);
    const hip = from(knee, THIGH, -58 * p);
    const shoulder = from(hip, TORSO, (sloppy ? 68 : 38) * p);
    const wrist: XY = [shoulder[0] + 0.12 + 0.38 * p, shoulder[1] + 0.48 * (1 - p)];
    return { ankle: [0, 0], knee, hip, shoulder, wrist, elbow: middle(shoulder, wrist, UPPER, FORE, 1) };
  }
  if (id === "lunge") {
    const knee: XY = from([0, 0], SHIN, 4 * p);
    const hip = from(knee, THIGH, -82 * p);
    const shoulder = from(hip, TORSO, (sloppy ? 42 : 5) * p);
    const ankle2: XY = [-0.86 * p, -0.04 * p];
    const hand = from(shoulder, 0.5, 176);
    return { ankle: [0, 0], knee, hip, shoulder, elbow: middle(shoulder, hand, UPPER, FORE, 1), wrist: hand, ankle2, knee2: middle(hip, ankle2, THIGH, SHIN, -1) };
  }
  const hip: XY = [0, -(SHIN + THIGH)];
  const lean = sloppy ? (id === "press" ? -28 : -24) * p : 0;
  const shoulder = from(hip, TORSO, lean);
  const base = { ankle: [0, 0] as XY, knee: [0, -SHIN] as XY, hip, shoulder };
  if (id === "press") {
    const up = 35 + 140 * p; // 0 = arm hanging down
    const elbow = from(shoulder, UPPER, 180 - up);
    return { ...base, elbow, wrist: from(elbow, FORE, 40 - 43 * p) };
  }
  const upper = 180 - (sloppy ? 25 * p : 4);
  const elbow = from(shoulder, UPPER, upper);
  return { ...base, elbow, wrist: from(elbow, FORE, upper - 12 - 122 * p) };
}

/** depth 0 = resting, 1 = hardest point. Units are metres, origin at the front foot. */
export function pose(id: string, depth: number, sloppy = false): Body {
  const f = figure(id, depth, sloppy);
  const pt = (p: XY, z = 0): Point => ({ x: p[0], y: p[1], z, visibility: 1 });
  const body: Body = Array.from({ length: 33 }, () => pt(f.shoulder));
  const put = (l: number, r: number, p: XY, q: XY = p) => { body[l] = pt(p, -0.02); body[r] = pt(q, 0.02); };
  const floor = id === "pushup";
  const nose: XY = floor ? [f.shoulder[0] + 0.17, f.shoulder[1] - 0.05] : [f.shoulder[0] + (f.shoulder[0] - f.hip[0]) * 0.35 + 0.07, f.shoulder[1] - 0.22];
  body[J.nose] = pt(nose);
  put(J.lEar, J.rEar, [nose[0] - 0.08, nose[1]]);
  put(J.lShoulder, J.rShoulder, f.shoulder);
  put(J.lElbow, J.rElbow, f.elbow);
  put(J.lWrist, J.rWrist, f.wrist);
  put(J.lHip, J.rHip, f.hip);
  put(J.lKnee, J.rKnee, f.knee, f.knee2);
  put(J.lAnkle, J.rAnkle, f.ankle, f.ankle2);
  const toe = (a: XY): XY => (floor ? [a[0] + 0.02, a[1] + 0.06] : [a[0] + 0.16, a[1] + 0.03]);
  put(J.lToe, J.rToe, toe(f.ankle), toe(f.ankle2 ?? f.ankle));
  put(J.lHeel, J.rHeel, f.ankle, f.ankle2);
  return body;
}

export type DemoRep = "good" | "sloppy" | "short" | "fast";
const PLAN: DemoRep[] = ["good", "good", "sloppy", "good", "short", "good", "fast", "good"];
const PAUSE = 450;
const length = (r: DemoRep) => (r === "fast" ? 620 : 2100);

/** Where the figure is, `t` milliseconds after the start. The plan repeats. */
export function demoPose(id: string, t: number, plan: DemoRep[] = PLAN): Body {
  const cycle = plan.reduce((n, r) => n + length(r) + PAUSE, 0);
  let at = t % cycle;
  for (const r of plan) {
    if (at < length(r)) return pose(id, ((1 - Math.cos((at / length(r)) * 2 * Math.PI)) / 2) * (r === "short" ? 0.62 : 1), r === "sloppy");
    at -= length(r);
    if (at < PAUSE) return pose(id, 0);
    at -= PAUSE;
  }
  return pose(id, 0);
}
