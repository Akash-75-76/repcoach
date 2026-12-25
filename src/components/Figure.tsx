import { BONES } from "@/lib/body";
import { pose } from "@/lib/demo";

/** Small still picture of the hardest point of an exercise, drawn from the same figure as the demo. */
export function Figure({ id }: { id: string }) {
  const b = pose(id, id === "pushup" ? 0.7 : 0.95);
  const xs = b.map((p) => p.x), ys = b.map((p) => p.y);
  const pad = 0.14;
  const [x0, x1, y0, y1] = [Math.min(...xs) - pad, Math.max(...xs) + pad, Math.min(...ys) - pad, Math.max(...ys) + pad];
  const h = Math.max(y1 - y0, 1.25), w = Math.max(x1 - x0, h);
  return (
    <svg className="figure" viewBox={`${(x0 + x1) / 2 - w / 2} ${y1 - h} ${w} ${h}`} aria-hidden="true">
      <g stroke="currentColor" strokeWidth=".075" strokeLinecap="round">
        {BONES.map(([a, c]) => <line key={`${a}-${c}`} x1={b[a]!.x} y1={b[a]!.y} x2={b[c]!.x} y2={b[c]!.y} />)}
      </g>
      <circle cx={b[0]!.x - 0.03} cy={b[0]!.y} r=".1" fill="currentColor" />
    </svg>
  );
}
