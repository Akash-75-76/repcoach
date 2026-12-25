import { BONES, type Body } from "./body";

const LINE = "#ffffff";
export const TONE = { good: "#12a150", fix: "#f5b700", plain: "#1f6fe5" };

/** Draws the skeleton. `spot` maps a body point to canvas pixels. */
export function drawBody(ctx: CanvasRenderingContext2D, body: Body, spot: (i: number) => [number, number], tone: string, scale: number) {
  ctx.lineCap = "round";
  const ok = (i: number) => body[i]!.visibility > 0.4;
  for (const [w, c] of [[13, LINE], [8, tone]] as const) {
    ctx.lineWidth = w * scale;
    ctx.strokeStyle = c;
    ctx.beginPath();
    for (const [a, b] of BONES) if (ok(a) && ok(b)) (ctx.moveTo(...spot(a)), ctx.lineTo(...spot(b)));
    ctx.stroke();
  }
  ctx.fillStyle = LINE;
  for (const i of new Set(BONES.flat())) {
    if (!ok(i)) continue;
    ctx.beginPath();
    ctx.arc(...spot(i), 4.5 * scale, 0, 7);
    ctx.fill();
  }
}
