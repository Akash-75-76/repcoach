// MediaPipe's runtime is served from our own site instead of a CDN.
import { copyFileSync, mkdirSync } from "node:fs";
mkdirSync("public/vision", { recursive: true });
for (const f of ["vision_wasm_internal.js", "vision_wasm_internal.wasm", "vision_wasm_module_internal.js", "vision_wasm_module_internal.wasm"])
  copyFileSync(`node_modules/@mediapipe/tasks-vision/wasm/${f}`, `public/vision/${f}`);
