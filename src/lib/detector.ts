import type { PoseLandmarker } from "@mediapipe/tasks-vision";

let ready: Promise<PoseLandmarker> | null = null;

/** Loads Google's MediaPipe pose model once, on the graphics chip if possible. */
export function getDetector(): Promise<PoseLandmarker> {
  ready ??= (async () => {
    const { FilesetResolver, PoseLandmarker } = await import("@mediapipe/tasks-vision");
    const files = await FilesetResolver.forVisionTasks("/vision");
    const make = (delegate: "GPU" | "CPU") =>
      PoseLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: "/models/pose_landmarker_lite.task", delegate },
        runningMode: "VIDEO",
        numPoses: 1,
      });
    return make("GPU").catch(() => make("CPU"));
  })();
  ready.catch(() => (ready = null));
  return ready;
}
