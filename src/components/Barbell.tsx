import type { Rep } from "@/lib/counter";

/** One plate goes on the bar for every rep: green is clean, yellow needs a fix, an empty ring did not count. */
export function Barbell({ reps, target }: { reps: Rep[]; target: number }) {
  const slots = Math.max(target, reps.length);
  const gap = Math.min(34, 560 / slots);
  const w = gap * 0.78;
  return (
    <svg className="barbell" viewBox="0 0 760 150" role="img" aria-label={`${reps.length} plates on the bar for this set`}>
      <rect x="0" y="69" width="760" height="12" rx="3" fill="#8d949e" />
      <rect x="96" y="50" width="18" height="50" rx="4" fill="#5b626d" />
      {Array.from({ length: slots }, (_, i) => {
        const r = reps[i];
        const x = 122 + i * gap;
        if (!r) return <rect key={i} x={x + w / 2 - 1.5} y="60" width="3" height="30" fill="#5b626d" opacity=".5" />;
        const h = r.kind === "good" ? 136 : r.kind === "fix" ? 108 : 78;
        return <rect key={i} className="plate" x={x + 2} y={75 - h / 2} width={w - 4} height={h} rx="5" fill={r.kind === "good" ? "#12a150" : r.kind === "fix" ? "#f5b700" : "#fff"} stroke={r.kind === "short" ? "#c8102e" : "#1b1e24"} strokeWidth="3" strokeDasharray={r.kind === "short" ? "7 5" : undefined} />;
      })}
    </svg>
  );
}
